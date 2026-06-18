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
    } else if (filePath.toLowerCase().endsWith('.webp')) {
      await resizeWebp(filePath);
    }
  }
}

async function resizeWebp(filePath) {
  const originalSize = fs.statSync(filePath).size;
  
  try {
    const image = sharp(filePath);
    const metadata = await image.metadata();
    
    // Check if image width or height exceeds 400px
    if (metadata.width > 400 || metadata.height > 400) {
      console.log(`Resizing: ${path.relative(publicDir, filePath)} (${metadata.width}x${metadata.height}, ${(originalSize / 1024).toFixed(1)} KB)...`);
      
      const buffer = await image
        .resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();
        
      fs.writeFileSync(filePath, buffer);
      const newSize = fs.statSync(filePath).size;
      const savings = ((originalSize - newSize) / originalSize * 100).toFixed(1);
      console.log(`  ✅ Done! New size: ${(newSize / 1024).toFixed(1)} KB (Saved ${savings}%)`);
    } else {
      console.log(`Skipping: ${path.relative(publicDir, filePath)} (Already small: ${metadata.width}x${metadata.height})`);
    }
  } catch (err) {
    console.error(`❌ Error resizing ${filePath}:`, err);
  }
}

(async () => {
  console.log('🚀 Starting WebP resizing to 400px max width/height using Sharp...');
  try {
    await walkDir(publicDir);
    console.log('🎉 All WebP images resized successfully!');
  } catch (err) {
    console.error('❌ Global script error:', err);
  }
})();
