"""Script para generar íconos PWA simples"""
from PIL import Image, ImageDraw, ImageFont
import os

def create_pwa_icon(size, filename):
    # Crear imagen con fondo azul
    img = Image.new('RGB', (size, size), color='#3b82f6')
    draw = ImageDraw.Draw(img)

    # Dibujar círculo interno más oscuro
    margin = size // 8
    draw.ellipse([margin, margin, size-margin, size-margin], fill='#1e40af')

    # Agregar texto "GV" (Gestión Vida)
    try:
        font_size = size // 3
        # Intentar usar una fuente del sistema
        try:
            font = ImageFont.truetype("arial.ttf", font_size)
        except:
            font = ImageFont.load_default()
    except:
        font = ImageFont.load_default()

    text = "📊"
    # Como el emoji puede no renderizar bien, usamos texto
    text = "GV"

    # Centrar texto
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    x = (size - text_width) // 2
    y = (size - text_height) // 2 - bbox[1]

    draw.text((x, y), text, fill='white', font=font)

    # Guardar
    output_path = os.path.join('frontend', 'public', filename)
    img.save(output_path, 'PNG')
    print(f"Creado: {filename}")

# Crear íconos
print("Generando iconos PWA...")
create_pwa_icon(192, 'pwa-192x192.png')
create_pwa_icon(512, 'pwa-512x512.png')
print("Iconos PWA generados exitosamente!")
