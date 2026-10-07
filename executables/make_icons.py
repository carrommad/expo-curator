"""
Script to generate multi-resolution Windows .ico files for Curator and Importer
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
VIEWER = ROOT / "viewer"


def render_master_curator_icon(dim: int = 512) -> Image.Image:
    """
    Curator Studio Icon:
    An elegant gallery exhibition framed picture with gold corner accents,
    displaying an artistic geometric landscape composition.
    """
    img = Image.new("RGBA", (dim, dim), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    margin = int(dim * 0.08)
    frame_w = dim - 2 * margin
    frame_h = int(frame_w * 0.82)
    top_y = int((dim - frame_h) / 2.0)

    # Outer Frame Shadow & Outer Bevel
    draw.rounded_rectangle(
        [margin - 4, top_y - 4, margin + frame_w + 4, top_y + frame_h + 4],
        radius=20,
        fill="#0B0F19",
    )

    # Luxury Wooden / Dark Titanium Frame
    draw.rounded_rectangle(
        [margin, top_y, margin + frame_w, top_y + frame_h],
        radius=18,
        fill="#1E293B",
        outline="#D97706",
        width=5,
    )

    # Inner Matting / Passe-Partout
    mat_m = int(dim * 0.045)
    in_x1, in_y1 = margin + mat_m, top_y + mat_m
    in_x2, in_y2 = margin + frame_w - mat_m, top_y + frame_h - mat_m
    draw.rectangle([in_x1, in_y1, in_x2, in_y2], fill="#0F172A", outline="#475569", width=2)

    # Artwork Canvas Area
    c_x1, c_y1 = in_x1 + 6, in_y1 + 6
    c_x2, c_y2 = in_x2 - 6, in_y2 - 6
    c_w, c_h = c_x2 - c_x1, c_y2 - c_y1

    # Artwork Background: Vivid twilight sky
    draw.rectangle([c_x1, c_y1, c_x2, c_y2], fill="#0284C7")

    # Vibrant Gallery Sun / Light Sphere
    sun_r = int(c_w * 0.16)
    sun_x = c_x1 + int(c_w * 0.72)
    sun_y = c_y1 + int(c_h * 0.35)
    draw.ellipse([sun_x - sun_r, sun_y - sun_r, sun_x + sun_r, sun_y + sun_r], fill="#FBBF24")

    # Foreground Geometric Mountains / Shapes
    # Mountain 1 (Deep Navy)
    draw.polygon(
        [(c_x1, c_y2), (c_x1 + int(c_w * 0.38), c_y1 + int(c_h * 0.32)), (c_x1 + int(c_w * 0.76), c_y2)],
        fill="#0F172A",
    )
    # Mountain 2 (Warm Slate)
    draw.polygon(
        [(c_x1 + int(c_w * 0.30), c_y2), (c_x1 + int(c_w * 0.68), c_y1 + int(c_h * 0.42)), (c_x2, c_y2)],
        fill="#334155",
    )

    # Gold corner fasteners
    corner_size = 14
    for cx, cy in [
        (margin + 12, top_y + 12),
        (margin + frame_w - 12, top_y + 12),
        (margin + 12, top_y + frame_h - 12),
        (margin + frame_w - 12, top_y + frame_h - 12),
    ]:
        draw.ellipse([cx - corner_size // 2, cy - corner_size // 2, cx + corner_size // 2, cy + corner_size // 2], fill="#F59E0B")

    return img


def render_master_importer_icon(dim: int = 512) -> Image.Image:
    """
    Importer Icon:
    A crisp stack of curated photographic prints with an emerald ingestion badge.
    """
    img = Image.new("RGBA", (dim, dim), (0, 0, 0, 0))

    # Back photo (left tilted, teal landscape)
    p1 = Image.new("RGBA", (int(dim * 0.62), int(dim * 0.68)), (0, 0, 0, 0))
    d1 = ImageDraw.Draw(p1)
    d1.rounded_rectangle([0, 0, p1.width, p1.height], radius=16, fill="#F1F5F9", outline="#94A3B8", width=3)
    d1.rectangle([14, 14, p1.width - 14, int(p1.height * 0.76)], fill="#0284C7")
    d1.polygon([(14, int(p1.height * 0.76)), (p1.width * 0.5, 50), (p1.width - 14, int(p1.height * 0.76))], fill="#0369A1")
    p1_rot = p1.rotate(14, resample=Image.Resampling.BICUBIC, expand=True)
    img.paste(p1_rot, (int(dim * 0.22), int(dim * 0.10)), p1_rot)

    # Middle photo (right tilted, sunset purple)
    p2 = Image.new("RGBA", (int(dim * 0.62), int(dim * 0.68)), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(p2)
    d2.rounded_rectangle([0, 0, p2.width, p2.height], radius=16, fill="#F8FAFC", outline="#94A3B8", width=3)
    d2.rectangle([14, 14, p2.width - 14, int(p2.height * 0.76)], fill="#8B5CF6")
    d2.ellipse([p2.width * 0.6, 25, p2.width * 0.85, 80], fill="#FDE047")
    p2_rot = p2.rotate(-10, resample=Image.Resampling.BICUBIC, expand=True)
    img.paste(p2_rot, (int(dim * 0.08), int(dim * 0.14)), p2_rot)

    # Front centered Polaroid photo (emerald landscape + sun)
    p3 = Image.new("RGBA", (int(dim * 0.64), int(dim * 0.72)), (0, 0, 0, 0))
    d3 = ImageDraw.Draw(p3)
    d3.rounded_rectangle([0, 0, p3.width, p3.height], radius=16, fill="#FFFFFF", outline="#475569", width=4)
    v_w = p3.width - 28
    v_h = int(p3.height * 0.76)
    d3.rectangle([14, 14, 14 + v_w, v_h], fill="#38BDF8")
    d3.ellipse([14 + v_w - 70, 24, 14 + v_w - 20, 74], fill="#F59E0B")
    d3.polygon([(14, v_h), (14 + v_w * 0.40, int(v_h * 0.45)), (14 + v_w * 0.85, v_h)], fill="#1E293B")
    d3.polygon([(14 + v_w * 0.30, v_h), (14 + v_w * 0.75, int(v_h * 0.55)), (14 + v_w, v_h)], fill="#475569")
    img.paste(p3, (int(dim * 0.16), int(dim * 0.16)), p3)

    # Ingestion / Plus Badge (Bottom Right)
    draw = ImageDraw.Draw(img)
    b_r = int(dim * 0.16)
    b_cx = int(dim * 0.78)
    b_cy = int(dim * 0.78)
    draw.ellipse([b_cx - b_r, b_cy - b_r, b_cx + b_r, b_cy + b_r], fill="#10B981", outline="#FFFFFF", width=6)
    p_len = int(b_r * 0.55)
    draw.line([(b_cx - p_len, b_cy), (b_cx + p_len, b_cy)], fill="#FFFFFF", width=10)
    draw.line([(b_cx, b_cy - p_len), (b_cx, b_cy + p_len)], fill="#FFFFFF", width=10)

    return img


def render_sol_de_mayo_icon(dim: int = 512) -> Image.Image:
    """
    Uruguay Sun of May (Sol de Mayo) Icon:
    16 alternating rays (8 straight + 8 wavy), golden disk, and serene face.
    """
    img = Image.new("RGBA", (dim, dim), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    cx, cy = dim / 2.0, dim / 2.0
    disk_r = dim * 0.20
    ray_outer = dim * 0.46
    ray_inner = dim * 0.19

    gold_ray = "#F4B810"
    ray_border = "#8D5B00"

    # Draw 16 rays (8 straight at 0, 45, 90... + 8 wavy at 22.5, 67.5...)
    for i in range(16):
        angle_deg = i * 22.5
        angle_rad = math.radians(angle_deg)
        cos_a = math.cos(angle_rad)
        sin_a = math.sin(angle_rad)

        if i % 2 == 0:
            # Straight Ray (triangle)
            perp_rad = angle_rad + math.pi / 2
            base_w = dim * 0.024
            tip_x = cx + ray_outer * cos_a
            tip_y = cy + ray_outer * sin_a
            b1_x = cx + ray_inner * cos_a + base_w * math.cos(perp_rad)
            b1_y = cy + ray_inner * sin_a + base_w * math.sin(perp_rad)
            b2_x = cx + ray_inner * cos_a - base_w * math.cos(perp_rad)
            b2_y = cy + ray_inner * sin_a - base_w * math.sin(perp_rad)
            draw.polygon([(b1_x, b1_y), (tip_x, tip_y), (b2_x, b2_y)], fill=gold_ray, outline=ray_border, width=2)
        else:
            # Wavy Ray
            tip_x = cx + ray_outer * cos_a
            tip_y = cy + ray_outer * sin_a
            perp_rad = angle_rad + math.pi / 2
            mid1_r = dim * 0.28
            mid1_w = dim * 0.045
            mid2_r = dim * 0.38
            mid2_w = -dim * 0.025
            
            p1_x = cx + mid1_r * cos_a + mid1_w * math.cos(perp_rad)
            p1_y = cy + mid1_r * sin_a + mid1_w * math.sin(perp_rad)
            p2_x = cx + mid2_r * cos_a + mid2_w * math.cos(perp_rad)
            p2_y = cy + mid2_r * sin_a + mid2_w * math.sin(perp_rad)
            
            base_x = cx + ray_inner * cos_a
            base_y = cy + ray_inner * sin_a
            
            draw.polygon([(base_x, base_y), (p1_x, p1_y), (tip_x, tip_y), (p2_x, p2_y)], fill=gold_ray, outline=ray_border, width=2)

    # Central Golden Sun Disk
    draw.ellipse([cx - disk_r, cy - disk_r, cx + disk_r, cy + disk_r], fill="#F8C72D", outline="#8D5B00", width=4)

    # Features (Eyes, nose, mouth) in warm chestnut
    feature_color = "#6A3800"
    # Eyebrows & almond eyes
    eye_offset_x = dim * 0.075
    eye_y = cy - dim * 0.045
    eye_w = dim * 0.038
    eye_h = dim * 0.018

    # Left eye
    draw.ellipse([cx - eye_offset_x - eye_w, eye_y - eye_h, cx - eye_offset_x + eye_w, eye_y + eye_h], fill="#FFFFFF", outline=feature_color, width=2)
    draw.ellipse([cx - eye_offset_x - dim * 0.015, eye_y - dim * 0.015, cx - eye_offset_x + dim * 0.015, eye_y + dim * 0.015], fill=feature_color)
    # Right eye
    draw.ellipse([cx + eye_offset_x - eye_w, eye_y - eye_h, cx + eye_offset_x + eye_w, eye_y + eye_h], fill="#FFFFFF", outline=feature_color, width=2)
    draw.ellipse([cx + eye_offset_x - dim * 0.015, eye_y - dim * 0.015, cx + eye_offset_x + dim * 0.015, eye_y + dim * 0.015], fill=feature_color)

    # Nose
    draw.polygon([(cx, cy - dim * 0.04), (cx + dim * 0.015, cy + dim * 0.03), (cx - dim * 0.015, cy + dim * 0.03)], fill="#E6A100", outline=feature_color, width=2)

    # Serene smile
    draw.arc([cx - dim * 0.07, cy + dim * 0.01, cx + dim * 0.07, cy + dim * 0.10], start=10, end=170, fill=feature_color, width=3)

    return img


def build_icon_file(render_fn, out_path: Path):
    """Generate multi-resolution .ico containing 16, 24, 32, 48, 64, 128, 256 pixel sizes."""
    master = render_fn(512)
    sizes = [16, 24, 32, 48, 64, 128, 256]
    resized_images = [master.resize((sz, sz), Image.Resampling.LANCZOS) for sz in sizes]
    resized_images[-1].save(
        out_path,
        format="ICO",
        sizes=[(sz, sz) for sz in sizes],
        append_images=resized_images[:-1],
    )
    # Also save master 256px and 64px PNG for web favicons
    if out_path.stem == "favicon":
        master.resize((64, 64), Image.Resampling.LANCZOS).save(out_path.parent / "favicon.png", format="PNG")
    print(f"[OK] Generated Windows icon {out_path.name} with standard resolutions: {sizes}")


if __name__ == "__main__":
    build_icon_file(render_master_curator_icon, VIEWER / "curator.ico")
    build_icon_file(render_master_importer_icon, VIEWER / "importer.ico")
    build_icon_file(render_sol_de_mayo_icon, VIEWER / "favicon.ico")

