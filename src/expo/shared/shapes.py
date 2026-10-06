from __future__ import annotations

import cv2
import numpy as np


def extract_shape_features(img_bgr: np.ndarray) -> dict[str, float | str | int]:
    """Extract edge density, contours, circularity, solidity, and geometric complexity."""
    h, w = img_bgr.shape[:2]
    aspect_ratio = float(w) / float(h)
    
    # Orientation category: horizontal, vertical, panoramic, square
    if aspect_ratio >= 1.85:
        orientation = "panoramic"
    elif aspect_ratio > 1.15:
        orientation = "horizontal"
    elif aspect_ratio < 0.88:
        orientation = "vertical"
    else:
        orientation = "square"

    # Scale for consistent edge/contour metrics
    max_dim = 400
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        small = cv2.resize(img_bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    else:
        small = img_bgr

    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Canny Edge Detection
    edges = cv2.Canny(blurred, 50, 150)
    edge_density = float(np.count_nonzero(edges)) / float(edges.size)

    # Contour Analysis
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    num_contours = len(contours)

    # Filter significant contours (area > 0.5% of total image)
    min_area = 0.005 * (small.shape[0] * small.shape[1])
    significant_contours = [c for c in contours if cv2.contourArea(c) > min_area]

    avg_circularity = 0.0
    avg_solidity = 0.0
    if significant_contours:
        circs = []
        solids = []
        for c in significant_contours:
            area = cv2.contourArea(c)
            perimeter = cv2.arcLength(c, True)
            if perimeter > 0:
                # Circularity: 4 * pi * Area / Perimeter^2 (1.0 = perfect circle)
                circularity = (4.0 * np.pi * area) / (perimeter * perimeter)
                circs.append(circularity)
            
            hull = cv2.convexHull(c)
            hull_area = cv2.contourArea(hull)
            if hull_area > 0:
                solids.append(area / hull_area)

        if circs:
            avg_circularity = float(np.mean(circs))
        if solids:
            avg_solidity = float(np.mean(solids))

    # Geometric complexity score: composite of edge density and contour count
    complexity_score = (edge_density * 100.0) + (min(num_contours, 200) / 10.0)

    if complexity_score < 5.0:
        shape_category = "minimal / smooth"
    elif complexity_score < 15.0:
        shape_category = "moderate / structured"
    else:
        shape_category = "dense / intricate"

    return {
        "aspect_ratio": round(aspect_ratio, 3),
        "orientation": orientation,
        "edge_density": round(edge_density, 4),
        "num_contours": num_contours,
        "num_significant_contours": len(significant_contours),
        "circularity": round(avg_circularity, 3),
        "solidity": round(avg_solidity, 3),
        "shape_complexity": round(complexity_score, 2),
        "shape_category": shape_category,
    }
