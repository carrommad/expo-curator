"""Expo Curator and Importer Package.

Submodules:
- shared: Core color & shape feature extraction
- curator: Interactive exhibition & book curation web studio
- importer: External drive in-place photo ingestion and classification
"""

from expo.shared.color import extract_color_features
from expo.shared.shapes import extract_shape_features
from expo.curator.viewer import main as run_curator
from expo.importer.importer import run_import_cli as run_importer

__all__ = [
    "extract_color_features",
    "extract_shape_features",
    "run_curator",
    "run_importer",
]
