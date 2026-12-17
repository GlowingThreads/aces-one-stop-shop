"""
Heady Glass photo editor
========================

Bulk-edits product photos of glass pieces for the Heady Glass page:

  1. Opens each photo (camera RAW files such as .CR2/.CR3/.NEF/.ARW/.DNG, iPhone HEIC, or JPG/PNG/TIFF).
     Live Photo video clips (.MOV) are skipped.
  2. Finds the glass piece with an AI subject-detection model (rembg).
  3. Crops a square around the piece, with some breathing room.
  4. Blurs and darkens the background, fading softly into the piece so
     see-through glass edges never look cut out.
  5. Reduces noise, then makes the piece pop: more contrast, a little extra crispness and colour on the glass,
     and the whole photo a touch darker.
  6. Saves a web-ready square JPG (default 1600 x 1600) for uploading to Lightspeed.

It also saves a "check" image per photo (original | what the AI found | result) in
the _check folder, so the few photos where the AI got it wrong are quick to spot.

Run it with run.bat (Windows), or:
    python heady_photos.py "C:\\path\\to\\raw photos"

Useful options (python heady_photos.py --help lists them all):
    --sample 10       only do the first 10 photos (to try the settings first)
    --margin 0.12     space around the piece, as a share of its size
    --blur 1.0        background blur strength (0 = no blur, 2 = twice as strong)
    --dim 0.5         how much to darken the background (0 = not at all, 1 = black)
    --denoise 4       noise reduction (0 = off, 10 = heavy)
    --darken 0.12     darken the background a little more (the piece is not darkened)
    --contrast 0.5    contrast boost (0 = none, 1 = strong)
    --clarity 0.3     extra crispness on the glass (0 = none)
    --brightness 1.15 brightness of the piece (1 = unchanged)
    --saturation 1.1  colour strength on the glass (1 = unchanged)
    --size 1600       width and height of the finished photo, in pixels
    --model birefnet-general   slower, often better on thin or clear glass
    --redo            process photos again even if the finished file already exists

Photos already finished are skipped, so you can stop it and run it again to carry on.
"""

from __future__ import annotations

import argparse
import csv
import sys
import time
import traceback
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps

RAW_EXTENSIONS = {
    ".cr2", ".cr3", ".crw", ".nef", ".nrw", ".arw", ".srf", ".sr2", ".dng", ".raf",
    ".orf", ".rw2", ".pef", ".srw", ".x3f", ".3fr", ".iiq", ".rwl", ".erf", ".kdc", ".mrw",
}
PLAIN_EXTENSIONS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".bmp", ".heic", ".heif"}
# Live Photos come with a short .MOV clip next to the still photo. Only the still is used; the clips are ignored.

# The AI model sees a copy of the photo this many pixels on its long side (it scales down internally anyway).
DETECT_SIZE = 1280


# ---------------------------------------------------------------------------------------------------------
# Loading
# ---------------------------------------------------------------------------------------------------------

def load_photo(path: Path) -> np.ndarray:
    """Returns the photo as an RGB uint8 array, the right way up."""
    if path.suffix.lower() in RAW_EXTENSIONS:
        import rawpy  # only needed for RAW files

        try:
            with rawpy.imread(str(path)) as raw:
                # Camera white balance, normal brightness, sRGB, 8-bit: close to the camera's own JPG.
                rgb = raw.postprocess(
                    use_camera_wb=True,
                    no_auto_bright=False,
                    auto_bright_thr=0.001,
                    output_bps=8,
                    output_color=rawpy.ColorSpace.sRGB,
                )
            return np.ascontiguousarray(rgb)
        except (rawpy.LibRawError, OSError) as raw_error:
            # Not a RAW file the reader can open (for example an iCloud preview saved with a .DNG name, or a
            # newer compressed ProRAW). Use the picture stored inside it instead, if there is one.
            rgb = picture_inside(path)
            if rgb is None:
                raise RuntimeError(f"not a readable RAW file and no picture inside it ({raw_error})") from raw_error
            return rgb

    return open_plain(path)


def picture_inside(path: Path) -> np.ndarray | None:
    """The largest picture stored in a RAW file that cannot be developed, or None."""
    import rawpy

    try:
        with rawpy.imread(str(path)) as raw:
            thumb = raw.extract_thumb()
        if thumb.format == rawpy.ThumbFormat.JPEG:
            import io

            with Image.open(io.BytesIO(thumb.data)) as im:
                return np.asarray(ImageOps.exif_transpose(im).convert("RGB")).copy()
        if thumb.format == rawpy.ThumbFormat.BITMAP:
            return np.ascontiguousarray(thumb.data)
    except Exception:
        pass
    try:
        return open_plain(path)  # some ".DNG" files are really a JPEG or HEIC
    except Exception:
        return None


def open_plain(path: Path) -> np.ndarray:
    """Opens a JPG, PNG, TIFF or HEIC photo as an RGB array, the right way up."""
    from pillow_heif import register_heif_opener  # iPhone photos (HEIC), also when saved under another name

    register_heif_opener()
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im)  # respect the camera's rotation flag
        return np.asarray(im.convert("RGB")).copy()


def find_photos(folder: Path, out_root: Path) -> list[Path]:
    """Every photo under the folder, skipping the output folder (so finished photos are never edited again)."""
    allowed = RAW_EXTENSIONS | PLAIN_EXTENSIONS
    photos = [
        p for p in folder.rglob("*")
        if p.is_file() and p.suffix.lower() in allowed and not p.is_relative_to(out_root)
    ]
    # If a RAW and a JPG of the same shot are both there, keep only the RAW.
    raw_stems = {(p.parent, p.stem.lower()) for p in photos if p.suffix.lower() in RAW_EXTENSIONS}
    photos = [
        p for p in photos
        if p.suffix.lower() in RAW_EXTENSIONS or (p.parent, p.stem.lower()) not in raw_stems
    ]
    return sorted(photos, key=lambda p: str(p).lower())


# ---------------------------------------------------------------------------------------------------------
# Finding the piece
# ---------------------------------------------------------------------------------------------------------

class PieceFinder:
    def __init__(self, model: str):
        from rembg import new_session

        print(f"Loading the AI model '{model}' (the first run downloads it, which can take a minute)...")
        self.session = new_session(model)

    def mask(self, rgb: np.ndarray) -> np.ndarray:
        """Returns a float mask (0..1) the size of the photo: 1 where the piece is."""
        from rembg import remove

        h, w = rgb.shape[:2]
        scale = min(1.0, DETECT_SIZE / max(h, w))
        small = cv2.resize(rgb, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA) if scale < 1 else rgb
        m = remove(Image.fromarray(small), session=self.session, only_mask=True)
        m = np.asarray(m, dtype=np.float32) / 255.0
        if m.shape[:2] != (h, w):
            m = cv2.resize(m, (w, h), interpolation=cv2.INTER_LINEAR)
        return np.clip(m, 0.0, 1.0)


def soften_mask(mask: np.ndarray) -> np.ndarray:
    """
    Glass is see-through, so the AI often gives it a weak or patchy mask. This fills small holes, grows the
    mask a little past the edge and feathers it, so the sharp area fades out gently instead of cutting in.
    """
    h, w = mask.shape
    unit = max(h, w)
    m = np.clip(mask * 1.6, 0.0, 1.0)  # count faint (clear glass) areas as part of the piece

    close_k = max(3, int(unit * 0.02) | 1)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close_k, close_k)))

    grow_k = max(3, int(unit * 0.004) | 1)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow_k, grow_k)))

    feather = max(1.0, unit * 0.005)
    m = cv2.GaussianBlur(m, (0, 0), feather)
    return np.clip(m, 0.0, 1.0)


def piece_box(mask: np.ndarray) -> tuple[int, int, int, int] | None:
    """Bounding box (x0, y0, x1, y1) of the piece, ignoring small specks. None if nothing was found."""
    binary = (mask > 0.3).astype(np.uint8)  # low, so faint clear-glass parts still count
    count, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    if count <= 1:
        return None
    areas = stats[1:, cv2.CC_STAT_AREA]
    biggest = areas.max()
    total = mask.shape[0] * mask.shape[1]
    # The piece, any sizeable parts of it, and any other sizeable pieces in a group shot
    keep = [i + 1 for i, a in enumerate(areas) if a >= biggest * 0.04 or a >= total * 0.003]
    xs0 = [stats[i, cv2.CC_STAT_LEFT] for i in keep]
    ys0 = [stats[i, cv2.CC_STAT_TOP] for i in keep]
    xs1 = [stats[i, cv2.CC_STAT_LEFT] + stats[i, cv2.CC_STAT_WIDTH] for i in keep]
    ys1 = [stats[i, cv2.CC_STAT_TOP] + stats[i, cv2.CC_STAT_HEIGHT] for i in keep]
    box = (min(xs0), min(ys0), max(xs1), max(ys1))
    if (box[2] - box[0]) * (box[3] - box[1]) < total * 0.002:  # a speck, not a piece
        return None
    return box


# ---------------------------------------------------------------------------------------------------------
# Cropping and blurring
# ---------------------------------------------------------------------------------------------------------

def background_colour(rgb: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """The typical colour of the backdrop (e.g. the black fabric): the median of the pixels that are not the piece."""
    step = max(1, max(rgb.shape[:2]) // 400)
    small, small_mask = rgb[::step, ::step], mask[::step, ::step]
    backdrop = small[small_mask < 0.1]
    if len(backdrop) < 50:
        return np.array([18, 18, 20], np.float32)
    return np.median(backdrop.reshape(-1, 3), axis=0).astype(np.float32)


def square_crop(rgb: np.ndarray, mask: np.ndarray, box, margin: float):
    """
    Cuts a square around the piece, with some space around it.

    Pieces often fill the frame or run off its edge, so the square can be bigger than the photo is on one side.
    The square is never made larger than the photo's long side (so a full-frame shot is not shrunk into a tiny
    picture), and any part of it past the photo's edge is filled with the backdrop colour, fading in from the
    photo's own edge. That area is blurred and darkened afterwards along with the rest of the background.
    """
    h, w = mask.shape
    x0, y0, x1, y1 = box
    side = int(round(max(x1 - x0, y1 - y0) * (1 + 2 * margin)))
    side = max(64, min(side, max(h, w)))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2

    def place(start_centre: float, length: int, lo: int, hi: int) -> int:
        """Where the square starts along one side of the photo."""
        if side <= length:  # fits: slide it to stay inside the photo
            return int(round(min(max(start_centre - side / 2, 0), length - side)))
        # Does not fit. Where the piece runs off one edge of the photo, keep that edge as the square's edge
        # (the piece then runs off the finished photo too, as it should) and put the fill on the other side.
        touch = max(2, int(length * 0.01))
        cut_low, cut_high = lo <= touch, hi >= length - touch
        if cut_low and not cut_high:
            return 0
        if cut_high and not cut_low:
            return length - side
        return int(round(start_centre - side / 2))

    left = place(cx, w, x0, x1)
    top = place(cy, h, y0, y1)

    pad_l, pad_t = max(0, -left), max(0, -top)
    pad_r, pad_b = max(0, left + side - w), max(0, top + side - h)
    if pad_l or pad_t or pad_r or pad_b:
        fill = background_colour(rgb, mask)
        stretched = cv2.copyMakeBorder(rgb, pad_t, pad_b, pad_l, pad_r, cv2.BORDER_REPLICATE).astype(np.float32)
        # 1 inside the photo, fading to 0 (pure backdrop colour) a short way past its edge.
        outside = cv2.copyMakeBorder(np.zeros((h, w), np.uint8), pad_t, pad_b, pad_l, pad_r,
                                     cv2.BORDER_CONSTANT, value=1)
        distance = cv2.distanceTransform(outside, cv2.DIST_L2, 5)
        fade = max(1.0, side * 0.05)
        weight = np.clip(1.0 - distance / fade, 0.0, 1.0)[..., None]
        rgb = np.clip(stretched * weight + fill * (1.0 - weight), 0, 255).astype(np.uint8)
        mask = cv2.copyMakeBorder(mask, pad_t, pad_b, pad_l, pad_r, cv2.BORDER_CONSTANT, value=0)
        left += pad_l
        top += pad_t
    return rgb[top:top + side, left:left + side], mask[top:top + side, left:left + side]


def solid_part(raw_mask: np.ndarray) -> np.ndarray:
    """
    Where the AI is confident the piece is (1), fading to 0 over its uncertain edge. Used to decide what gets
    darkened and what gets the "pop" treatment, so the soft blending edge around the piece is darkened like the
    backdrop and never shows as a grey fog.
    """
    return np.clip(raw_mask * 2.0, 0.0, 1.0)


def blur_background(rgb: np.ndarray, mask: np.ndarray, raw_mask: np.ndarray, blur: float, dim: float) -> np.ndarray:
    """Keeps the piece sharp and blurs/darkens everything else, blending through the soft mask."""
    side = rgb.shape[0]
    img = rgb.astype(np.float32)
    if blur > 0:
        # Blur only the backdrop: the piece is left out of the blur, so its colours do not smear outward into a
        # glow around it. Where the piece was, the blur fills in from the surrounding backdrop.
        sigma = side * 0.018 * blur
        keep = np.clip(1.0 - mask * 1.5, 0.0, 1.0)
        summed = cv2.GaussianBlur(img * keep[..., None], (0, 0), sigma)
        weight = cv2.GaussianBlur(keep, (0, 0), sigma)[..., None]
        plain = cv2.GaussianBlur(img, (0, 0), sigma)
        background = np.where(weight > 0.02, summed / np.maximum(weight, 1e-6), plain)
    else:
        background = img.copy()
    m = mask[..., None]
    out = img * m + background * (1.0 - m)
    if dim > 0:
        # Darken the backdrop, more towards the corners (a soft vignette), so the eye goes to the piece. Only the
        # part the AI is sure is glass is spared, so the bit of fabric kept along the glass's soft edge is darkened
        # too and does not show as a grey fog around the piece.
        yy, xx = np.mgrid[0:side, 0:side].astype(np.float32)
        dist = np.sqrt((xx - side / 2) ** 2 + (yy - side / 2) ** 2) / (side / np.sqrt(2))
        shade = np.clip(1.0 - dim * (0.6 + 0.4 * dist), 0.0, 1.0)[..., None]
        solid = solid_part(raw_mask)[..., None]
        out = out * (shade + (1.0 - shade) * solid)
    return np.clip(out, 0, 255).astype(np.uint8)


def make_it_pop(rgb: np.ndarray, raw_mask: np.ndarray, darken: float, contrast: float, clarity: float,
                saturation: float, brightness: float) -> np.ndarray:
    """
    The finishing look: makes the glass stand out from the dark backdrop.

      clarity     crispness on the piece only, over a small radius, so textures, frit and seams read clearly
                  without a glow around the edges
      saturation  a gentle colour boost on the piece only, so the glass colours are richer
      brightness  lifts the piece (1 = unchanged), without blowing out highlights
      contrast    an S-curve: full strength on the backdrop, gentler on the glass so its mid-tones stay bright
      darken      lowers the brightness of the backdrop only
    """
    side = rgb.shape[0]
    img = rgb.astype(np.float32) / 255.0
    m = solid_part(raw_mask)[..., None]

    if clarity > 0:
        soft = cv2.GaussianBlur(img, (0, 0), max(1.0, side * 0.004))
        img = img + (img - soft) * clarity * m

    if saturation != 1.0:
        grey = (img * np.array([0.299, 0.587, 0.114], np.float32)).sum(axis=2, keepdims=True)
        boosted = grey + (img - grey) * saturation
        img = img * (1.0 - m) + boosted * m

    if brightness != 1.0:
        # Lift the shadows and mid-tones more than the highlights, so the shine on the glass does not clip.
        lifted = 1.0 - (1.0 - np.clip(img, 0.0, 1.0)) ** brightness
        img = img * (1.0 - m) + lifted * m

    img = np.clip(img, 0.0, 1.0)
    if contrast > 0:
        s_curve = img * img * (3.0 - 2.0 * img)  # smooth S-shape that stays inside 0..1
        strength = contrast * (1.0 - 0.6 * m)  # the glass gets 40% of the contrast, the backdrop all of it
        img = img + (s_curve - img) * strength

    if darken > 0:
        img = img * (1.0 - darken * (1.0 - m))  # the backdrop only

    return (np.clip(img, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)


def center_square(rgb: np.ndarray) -> np.ndarray:
    h, w = rgb.shape[:2]
    side = min(h, w)
    top, left = (h - side) // 2, (w - side) // 2
    return rgb[top:top + side, left:left + side]


# ---------------------------------------------------------------------------------------------------------
# Saving
# ---------------------------------------------------------------------------------------------------------

def save_image(rgb: np.ndarray, path: Path, fmt: str, quality: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray(rgb)
    if fmt == "webp":
        im.save(path, "WEBP", quality=quality, method=6)
    else:
        im.save(path, "JPEG", quality=quality, optimize=True, progressive=True, subsampling=0)


def check_image(original: np.ndarray, mask: np.ndarray, result: np.ndarray, box) -> np.ndarray:
    """Side by side: original with the detected box | what the AI found (green) | finished photo."""
    tile = 420
    h, w = original.shape[:2]
    scale = tile / max(h, w)
    small = cv2.resize(original, (max(1, round(w * scale)), max(1, round(h * scale))), interpolation=cv2.INTER_AREA)
    small_mask = cv2.resize(mask, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_AREA)

    boxed = small.copy()
    if box:
        x0, y0, x1, y1 = (int(round(v * scale)) for v in box)
        cv2.rectangle(boxed, (x0, y0), (x1, y1), (255, 60, 60), 2)

    overlay = (small.astype(np.float32) * 0.35).copy()
    overlay[..., 1] += small_mask * 170
    overlay = np.clip(overlay, 0, 255).astype(np.uint8)

    def fit(img):
        canvas = np.full((tile, tile, 3), 24, np.uint8)
        ih, iw = img.shape[:2]
        if ih > tile or iw > tile:
            s = tile / max(ih, iw)
            img = cv2.resize(img, (round(iw * s), round(ih * s)), interpolation=cv2.INTER_AREA)
            ih, iw = img.shape[:2]
        canvas[(tile - ih) // 2:(tile - ih) // 2 + ih, (tile - iw) // 2:(tile - iw) // 2 + iw] = img
        return canvas

    gap = np.full((tile, 8, 3), 255, np.uint8)
    return np.hstack([fit(boxed), gap, fit(overlay), gap, fit(result)])


def output_name(photo: Path, root: Path, ext: str) -> Path:
    """Keeps sub-folders (e.g. one per artist) and uses a tidy, web-safe file name."""
    rel = photo.relative_to(root)
    safe = "".join(c if c.isalnum() or c in "-_" else "-" for c in rel.stem).strip("-").lower()
    while "--" in safe:
        safe = safe.replace("--", "-")
    return rel.parent / f"{safe or 'photo'}.{ext}"


# ---------------------------------------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------------------------------------

def process(photo: Path, finder: PieceFinder, args) -> tuple[np.ndarray, np.ndarray, str]:
    rgb = load_photo(photo)
    raw_mask = finder.mask(rgb)
    box = piece_box(raw_mask)
    if box is None:
        # Nothing found: fall back to a plain centre crop with no blur, and flag it in the log.
        crop = center_square(rgb)
        result = cv2.resize(crop, (args.size, args.size), interpolation=cv2.INTER_AREA)
        return result, check_image(rgb, raw_mask, result, None), "piece not found - centre crop, no blur"

    mask = soften_mask(raw_mask)
    crop, crop_mask = square_crop(rgb, mask, box, args.margin)
    _, crop_raw = square_crop(rgb, raw_mask, box, args.margin)
    enlarged = args.size / crop.shape[0]
    interp = cv2.INTER_AREA if enlarged <= 1 else cv2.INTER_LANCZOS4
    crop = cv2.resize(crop, (args.size, args.size), interpolation=interp)
    if args.denoise > 0:
        # Clean up sensor noise and compression specks before the contrast and crispness steps, which would
        # otherwise make them stand out. Done at the finished size, so it is quick.
        crop = cv2.fastNlMeansDenoisingColored(crop, None, args.denoise, args.denoise, 5, 15)
    crop_mask = cv2.resize(crop_mask, (args.size, args.size), interpolation=cv2.INTER_LINEAR)
    crop_raw = cv2.resize(crop_raw, (args.size, args.size), interpolation=cv2.INTER_LINEAR)
    result = blur_background(crop, crop_mask, crop_raw, args.blur, args.dim)
    result = make_it_pop(result, crop_raw, args.darken, args.contrast, args.clarity, args.saturation,
                         args.brightness)

    note = "ok"
    covered = float((raw_mask > 0.5).mean())
    if covered > 0.75:
        note = "check: AI selected most of the photo"
    elif covered < 0.01:
        note = "check: AI found only a small area"
    elif enlarged > 1.25:
        note = f"check: piece is small in the photo, enlarged {enlarged:.1f}x (may look soft)"
    return result, check_image(rgb, raw_mask, result, box), note


def main() -> int:
    parser = argparse.ArgumentParser(description="Crop and blur the background of heady glass photos.")
    parser.add_argument("folder", help="Folder with the photos (sub-folders are included)")
    parser.add_argument("--out", help="Where to save the finished photos (default: <folder>\\_edited)")
    parser.add_argument("--size", type=int, default=1600, help="Finished photo width and height in pixels (default 1600)")
    parser.add_argument("--margin", type=float, default=0.12, help="Space around the piece, share of its size (default 0.12)")
    parser.add_argument("--blur", type=float, default=1.0, help="Background blur strength, 0 = none (default 1.0)")
    parser.add_argument("--dim", type=float, default=0.5, help="Darken the background, 0..1 (default 0.5)")
    parser.add_argument("--denoise", type=float, default=4,
                        help="Noise reduction strength, 0 = off, 3-6 normal, 10 = heavy (default 4)")
    parser.add_argument("--darken", type=float, default=0.12,
                        help="Darken the background a little more, 0..1; the piece is not darkened (default 0.12)")
    parser.add_argument("--contrast", type=float, default=0.5, help="Contrast boost, 0 = none, 1 = strong (default 0.5)")
    parser.add_argument("--clarity", type=float, default=0.3,
                        help="Extra crispness on the glass, 0 = none (default 0.3)")
    parser.add_argument("--brightness", type=float, default=1.15,
                        help="Brightness of the piece, 1 = unchanged, 1.3 = much brighter (default 1.15)")
    parser.add_argument("--saturation", type=float, default=1.1,
                        help="Colour strength on the glass, 1 = unchanged (default 1.1)")
    parser.add_argument("--format", choices=["jpg", "webp"], default="jpg", help="File type to save (default jpg)")
    parser.add_argument("--quality", type=int, default=90, help="Compression quality 1..100 (default 90)")
    parser.add_argument("--model", default="isnet-general-use",
                        help="AI model: isnet-general-use (default, fast), birefnet-general (slower, finer), u2net")
    parser.add_argument("--sample", type=int, default=0, help="Only do the first N photos, to try settings")
    parser.add_argument("--redo", action="store_true", help="Redo photos that are already finished")
    parser.add_argument("--no-check", action="store_true", help="Do not save the _check comparison images")
    args = parser.parse_args()

    root = Path(args.folder).expanduser().resolve()
    if not root.is_dir():
        print(f"Folder not found: {root}")
        return 1
    out_root = Path(args.out).expanduser().resolve() if args.out else root / "_edited"
    check_root = out_root / "_check"
    if not 64 <= args.size <= 8000:
        print("--size must be between 64 and 8000")
        return 1
    args.quality = min(100, max(1, args.quality))

    photos = find_photos(root, out_root)
    if args.sample:
        photos = photos[: args.sample]
    if not photos:
        print(f"No photos found in {root}")
        return 1

    print(f"Found {len(photos)} photo(s). Finished photos go to: {out_root}")
    finder = PieceFinder(args.model)

    log_path = out_root / "edit-log.csv"
    out_root.mkdir(parents=True, exist_ok=True)
    new_log = not log_path.exists()
    started = time.time()
    done = skipped = failed = flagged = 0

    with open(log_path, "a", newline="", encoding="utf-8") as log_file:
        log = csv.writer(log_file)
        if new_log:
            log.writerow(["original", "finished", "result"])

        for n, photo in enumerate(photos, 1):
            target = out_root / output_name(photo, root, args.format)
            label = f"[{n}/{len(photos)}] {photo.relative_to(root)}"
            if target.exists() and not args.redo:
                skipped += 1
                print(f"{label}  already done, skipped")
                continue
            try:
                result, check, note = process(photo, finder, args)
                save_image(result, target, args.format, args.quality)
                if not args.no_check:
                    save_image(check, check_root / target.relative_to(out_root).with_suffix(".jpg"), "jpg", 82)
                done += 1
                if note != "ok":
                    flagged += 1
                log.writerow([str(photo), str(target), note])
                print(f"{label}  {note}")
            except KeyboardInterrupt:
                print("\nStopped. Run it again to carry on where it left off.")
                return 130
            except Exception as exc:  # one bad file should not stop the other 399
                failed += 1
                log.writerow([str(photo), "", f"failed: {exc}"])
                print(f"{label}  FAILED: {exc}")
                traceback.print_exc(limit=1)
            log_file.flush()

    minutes = (time.time() - started) / 60
    print()
    print(f"Done in {minutes:.1f} min: {done} edited, {skipped} skipped (already done), {failed} failed, "
          f"{flagged} to double-check.")
    print(f"Finished photos: {out_root}")
    if not args.no_check:
        print(f"Side-by-side checks: {check_root}")
    print(f"Log (open in Excel, sort by 'result'): {log_path}")
    return 0 if failed == 0 else 2


if __name__ == "__main__":
    sys.exit(main())
