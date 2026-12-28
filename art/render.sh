#!/bin/sh
set -e
clang++ -std=c++17 -O3 -ffast-math -I/opt/homebrew/include -L/opt/homebrew/lib art/studio.cpp -lpng -o art/studio
art/studio "$@"
