from __future__ import annotations

import cv2
import numpy as np


def extract_color_features(img_bgr: np.ndarray, n_clusters: int = 5) -> dict[str, float | str | list[float]]:
    """Extract dominant hue, saturation, brightness, and color palette."""
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)

    # Subsample for speed
    h, w = img_rgb.shape[:2]
    max_dim = 150
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        small_rgb = cv2.resize(img_rgb, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        small_hsv = cv2.resize(hsv, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    else:
        small_rgb = img_rgb
        small_hsv = hsv

    pixels_rgb = small_rgb.reshape(-1, 3).astype(np.float32)
    pixels_hsv = small_hsv.reshape(-1, 3).astype(np.float32)

    # Global means
    mean_h = float(np.mean(pixels_hsv[:, 0]) * 2.0)  # OpenCV hue [0, 179] -> [0, 360]
    mean_s = float(np.mean(pixels_hsv[:, 1]) / 255.0)
    mean_v = float(np.mean(pixels_hsv[:, 2]) / 255.0)

    # Native OpenCV K-Means clustering for dominant colors (zero sklearn dependency)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 10, 1.0)
    flags = cv2.KMEANS_PP_CENTERS
    compactness, labels, centers = cv2.kmeans(pixels_rgb, n_clusters, None, criteria, 3, flags)
    labels = labels.flatten()
    counts = np.bincount(labels, minlength=n_clusters)
    dominant_cluster_idx = int(np.argmax(counts))
    dominant_rgb = centers[dominant_cluster_idx]

    # Convert dominant RGB to HSV
    dom_bgr = np.uint8([[[dominant_rgb[2], dominant_rgb[1], dominant_rgb[0]]]])
    dom_hsv = cv2.cvtColor(dom_bgr, cv2.COLOR_BGR2HSV)[0, 0]
    dom_hue = float(dom_hsv[0] * 2.0)  # 0 to 360
    dom_sat = float(dom_hsv[1] / 255.0)  # 0 to 1
    dom_val = float(dom_hsv[2] / 255.0)  # 0 to 1

    # Check if true monochrome / grayscale (calibrated to clean 30 photos)
    v_max = max(dominant_rgb)
    v_min = min(dominant_rgb)
    rel_spread = (v_max - v_min) / max(v_max, 10.0)
    mono_score = (dom_sat * 0.5) + (rel_spread * 0.5)
    is_monochrome = mono_score <= 0.029

    if is_monochrome:
        color_bucket = "monochrome"
        # Sort monochrome by brightness: pure black (0) to pure white (1)
        sort_key_color = 1000.0 + dom_val
    else:
        # Categorize into hue sectors
        sort_key_color = dom_hue
        if dom_hue < 20 or dom_hue >= 340:
            color_bucket = "red"
        elif dom_hue < 45:
            color_bucket = "orange"
        elif dom_hue < 70:
            color_bucket = "yellow"
        elif dom_hue < 160:
            color_bucket = "green"
        elif dom_hue < 260:
            color_bucket = "blue"
        else:
            color_bucket = "purple"

    return {
        "dominant_hue": round(float(dom_hue), 2),
        "dominant_saturation": round(float(dom_sat), 3),
        "dominant_value": round(float(dom_val), 3),
        "mean_hue": round(float(mean_h), 2),
        "mean_saturation": round(float(mean_s), 3),
        "mean_brightness": round(float(mean_v), 3),
        "dominant_rgb": [round(float(c), 1) for c in dominant_rgb],
        "is_monochrome": bool(is_monochrome),
        "color_bucket": str(color_bucket),
        "color_sort_key": round(float(sort_key_color), 2),
    }
