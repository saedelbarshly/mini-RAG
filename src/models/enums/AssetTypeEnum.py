from enum import Enum

class AssetType(Enum):
    FILE = "file"


class AssetStatus(Enum):
    """How far a file has come. Kept in asset_config, next to the name the user gave it."""
    UPLOADED = "uploaded"
    READ = "read"          # split into chunks, not searchable yet
    READY = "ready"
    FAILED = "failed"      # can not be read, asset_config["error"] says why