#!/usr/bin/env python3
"""Create minimal placeholder PNG icons."""
import struct
import zlib

def create_png(width, height, filename):
    """Create a simple blue PNG with minimal structure."""
    # PNG signature
    png_signature = b'\x89PNG\r\n\x1a\n'

    # IHDR chunk - Image header
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    ihdr_chunk = struct.pack('>I', 13) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc)

    # Create blue pixel data (RGB: 0, 0, 255)
    pixels = b''
    for y in range(height):
        pixels += b'\x00'  # Filter type for this scanline
        for x in range(width):
            pixels += b'\x00\x00\xff'  # Blue pixel (R=0, G=0, B=255)

    # IDAT chunk - Image data (compressed)
    compressed_pixels = zlib.compress(pixels, 9)
    idat_crc = zlib.crc32(b'IDAT' + compressed_pixels)
    idat_chunk = struct.pack('>I', len(compressed_pixels)) + b'IDAT' + compressed_pixels + struct.pack('>I', idat_crc)

    # IEND chunk - End of image
    iend_crc = zlib.crc32(b'IEND')
    iend_chunk = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc)

    # Write PNG file
    with open(filename, 'wb') as f:
        f.write(png_signature + ihdr_chunk + idat_chunk + iend_chunk)

    print(f"Created {filename} ({width}x{height})")

if __name__ == '__main__':
    sizes = [16, 48, 128]
    for size in sizes:
        create_png(size, size, f'icons/icon-{size}.png')
