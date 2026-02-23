const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const upload = document.getElementById('imageUpload');
const downloadBtn = document.getElementById('download');
const sliders = {
    brightness: document.getElementById('brightness'),
    contrast: document.getElementById('contrast'),
    saturation: document.getElementById('saturation'),
    blur: document.getElementById('blur')
};
const grayscaleBtn = document.getElementById('grayscale');
const sepiaBtn = document.getElementById('sepia');
const resetBtn = document.getElementById('reset');

let originalImageData = null;
let settings = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    grayscale: false,
    sepia: false
};

function applyFilters(imageData) {
    const data = new Uint8ClampedArray(imageData.data);
    let r, g, b, gray;

    for (let i = 0; i < data.length; i += 4) {
        r = data[i];
        g = data[i + 1];
        b = data[i + 2];

        // Grayscale
        if (settings.grayscale) {
            gray = 0.3 * r + 0.59 * g + 0.11 * b;
            r = g = b = gray;
        }

        // Sepia
        if (settings.sepia) {
            gray = 0.3 * r + 0.59 * g + 0.11 * b;
            r = Math.min(255, gray + 40);
            g = Math.min(255, gray + 15);
            b = gray;
        }

        // Brightness
        r = Math.min(255, r * (settings.brightness / 100));
        g = Math.min(255, g * (settings.brightness / 100));
        b = Math.min(255, b * (settings.brightness / 100));

        // Contrast
        const factor = (259 * (settings.contrast + 255)) / (255 * (259 - settings.contrast));
        r = factor * (r - 128) + 128;
        g = factor * (g - 128) + 128;
        b = factor * (b - 128) + 128;

        // Saturation (simplified)
        if (settings.saturation < 100) {
            gray = 0.3 * r + 0.59 * g + 0.11 * b;
            r = gray + (r - gray) * (settings.saturation / 100);
            g = gray + (g - gray) * (settings.saturation / 100);
            b = gray + (b - gray) * (settings.saturation / 100);
        } else if (settings.saturation > 100) {
            const desat = 0.3 * r + 0.59 * g + 0.11 * b;
            r = desat + (r - desat) * (settings.saturation / 100);
            g = desat + (g - desat) * (settings.saturation / 100);
            b = desat + (b - desat) * (settings.saturation / 100);
        }

        data[i] = Math.max(0, Math.min(255, r));
        data[i + 1] = Math.max(0, Math.min(255, g));
        data[i + 2] = Math.max(0, Math.min(255, b));
    }

    // Simple blur (stack multiple times for effect)
    for (let blurPass = 0; blurPass < settings.blur; blurPass++) {
        const tempData = new Uint8ClampedArray(data);
        for (let y = 1; y < canvas.height - 1; y++) {
            for (let x = 1; x < canvas.width - 1; x++) {
                const idx = (y * canvas.width + x) * 4;
                for (let c = 0; c < 3; c++) {
                    data[idx + c] = (
                        tempData[idx - 4 + c] +
                        tempData[idx + 4 + c] +
                        tempData[idx - canvas.width * 4 + c] +
                        tempData[idx + canvas.width * 4 + c]
                    ) / 4;
                }
            }
        }
    }

    return new ImageData(data, canvas.width, canvas.height);
}

function renderImage() {
    if (!originalImageData) return;
    const filteredData = applyFilters(originalImageData);
    ctx.putImageData(filteredData, 0, 0);
}

function resetSettings() {
    settings = {
        brightness: 100,
        contrast: 100,
        saturation: 100,
        blur: 0,
        grayscale: false,
        sepia: false
    };
    Object.keys(sliders).forEach(key => sliders[key].value = settings[key]);
    grayscaleBtn.textContent = 'Grayscale';
    sepiaBtn.textContent = 'Sepia';
    if (originalImageData) renderImage();
}

upload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                canvas.width = img.width;
                canvas.height = img.height;
                ctx.drawImage(img, 0, 0);
                originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                resetSettings();
                renderImage();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
});

Object.keys(sliders).forEach(key => {
    sliders[key].addEventListener('input', (e) => {
        settings[key] = parseFloat(e.target.value);
        renderImage();
    });
});

grayscaleBtn.addEventListener('click', () => {
    settings.grayscale = !settings.grayscale;
    grayscaleBtn.textContent = settings.grayscale ? 'Grayscale OFF' : 'Grayscale';
    renderImage();
});

sepiaBtn.addEventListener('click', () => {
    settings.sepia = !settings.sepia;
    sepiaBtn.textContent = settings.sepia ? 'Sepia OFF' : 'Sepia';
    renderImage();
});

resetBtn.addEventListener('click', resetSettings);

downloadBtn.addEventListener('click', () => {
    if (!originalImageData) {
        alert('Upload an image first!');
        return;
    }
    const link = document.createElement('a');
    link.download = 'ai-edited-photo.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
});
