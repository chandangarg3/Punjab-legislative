"""Assemble a public-only project-site directory. Does not upload or enable Pages."""
import argparse
from pathlib import Path

if __package__:
    from . import preview
else:
    import preview


def build(target):
    files = preview.routes()
    if set(files) != {"/" + name for name in preview.PUBLIC} | {"/web/inventory.html"}:
        raise ValueError("Unexpected preview file")
    output = {".nojekyll": b""}
    for path, body in files.items():
        key = path.removeprefix("/web/") if path.startswith("/web/") else path[1:]
        if key in output or ".." in Path(key).parts or Path(key).is_absolute():
            raise ValueError("Bad static destination")
        if key.endswith(".js"):
            body = body.replace(b"'../data/", b"'./data/")
        if key.endswith(".html") and (b"data-private" in body or b"/review/" in body):
            raise ValueError("Refusing a review interface")
        output[key] = body
    if "index.html" not in output:
        raise ValueError("Missing entry point")
    # Never merge output with pre-existing assets or private data.
    target.mkdir(parents=True, exist_ok=False)
    for name, blob in sorted(output.items()):
        path = target / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(blob)
    return len(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", type=Path, help="A new output directory")
    target = parser.parse_args().target
    print(build(target), "files written to", target)
