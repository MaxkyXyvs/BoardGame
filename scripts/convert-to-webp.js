const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const publicDir = path.join(__dirname, '../public');
const srcDirs = [
  path.join(__dirname, '../app'),
  path.join(__dirname, '../components'),
  path.join(__dirname, '../utils'),
  path.join(__dirname, '../server'),
];

// 1. Walk publicDir and convert PNGs to WebP, then delete original PNGs
async function convertPngsToWebp(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      await convertPngsToWebp(filePath);
    } else if (filePath.toLowerCase().endsWith('.png')) {
      const webpPath = filePath.substring(0, filePath.length - 4) + '.webp';
      console.log(`Converting: ${path.relative(publicDir, filePath)} -> ${path.relative(publicDir, webpPath)}`);
      try {
        await sharp(filePath)
          .webp({ quality: 85 })
          .toFile(webpPath);
        
        // Delete original PNG
        fs.unlinkSync(filePath);
        console.log(`  Deleted original PNG`);
      } catch (err) {
        console.error(`  Error converting ${file}:`, err);
      }
    }
  }
}

// 2. Walk code directories and update references
function updateCodeReferences(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      updateCodeReferences(filePath);
    } else {
      const ext = path.extname(file).toLowerCase();
      if (['.js', '.jsx', '.ts', '.tsx', '.json'].includes(ext)) {
        let content = fs.readFileSync(filePath, 'utf8');
        let modified = false;

        // Pattern 1: /roles/xxx.png, /dalmuti-roles/xxx.png, /ek-cards/xxx.png
        const assetRegex = /\/(roles|dalmuti-roles|ek-cards)\/([^.\s"']+)\.png/gi;
        if (assetRegex.test(content)) {
          content = content.replace(assetRegex, '/$1/$2.webp');
          modified = true;
        }

        // Pattern 2: /xxx-icon.png
        const iconRegex = /\/(werewolf-icon|exploding-kittens-icon|dalmuti-icon)\.png/gi;
        if (iconRegex.test(content)) {
          content = content.replace(iconRegex, '/$1.webp');
          modified = true;
        }

        if (modified) {
          fs.writeFileSync(filePath, content, 'utf8');
          console.log(`Updated references in: ${path.relative(path.join(__dirname, '..'), filePath)}`);
        }
      }
    }
  }
}

(async () => {
  console.log('🚀 Starting PNG to WebP conversion...');
  await convertPngsToWebp(publicDir);
  console.log('🎉 Image conversion complete. Updating code references...');
  for (const dir of srcDirs) {
    if (fs.existsSync(dir)) {
      updateCodeReferences(dir);
    }
  }
  console.log('✨ All done!');
})();
