#!/usr/bin/env python3
"""Rebuild docs/ from site/ so Cloudflare Pages matches the deployed site."""
import os
import runpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("HONEST_SITE_OUT", os.path.join(ROOT, "docs"))
runpy.run_path(os.path.join(ROOT, "site", "tools", "build.py"), run_name="__main__")
