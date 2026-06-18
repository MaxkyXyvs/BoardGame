const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const publicDir = path.join(__dirname, '../public');

async function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      await walkDir(filePath);
    } else if (filePath.toLowerCase().endsWith('.png')) {
      await optimizePng(filePath);
    }
  }
}

async function optimizePng(filePath) {
  const originalSize = fs.statSync(filePath).size;
  if (originalSize < 1024 * 50) {
    // Skip already small images (< 50 KB)
    console.log(`Skipping already small image: ${path.relative(publicDir, filePath)}`);
    return;
  }
  
  console.log(`Optimizing: ${path.relative(publicDir, filePath)} (${(originalSize / 1024 / 1024).toFixed(2)} MB)...`);
  
  try {
    // Load file into memory buffer first to allow in-place overwrite
    const buffer = await sharp(filePath)
      .png({ quality: 80, palette: true, compressionLevel: 9 })
      .toBuffer();
      
    fs.writeFileSync(filePath, buffer);
    const newSize = fs.statSync(filePath).size;
    const savings = ((originalSize - newSize) / originalSize * 100).toFixed(1);
    console.log(`✅ Done! New size: ${(newSize / 1024).toFixed(1)} KB (Saved ${savings}%)`);
  } catch (err) {
    console.error(`❌ Error optimizing ${filePath}:`, err);
  }
}

(async () => {
  console.log('🚀 Starting PNG image optimization using Sharp...');
  try {
    await walkDir(publicDir);
    console.log('🎉 All PNG images optimized successfully!');
  } catch (err) {
    console.error('❌ Global script error:', err);
  }
})();
