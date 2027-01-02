import path from 'path';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => {
    const assets = path.resolve(__dirname, 'public');
    const photos = ['thuc-hanh.jpg', 'lap-trinh.jpg', 'thiet-ke.jpg', 'phong-may.jpg'];
    const complete = (dir: string) => photos.every(name => existsSync(path.join(dir, name)));
    const album = complete(path.join(assets, 'album')) ? 'album/'
      : command === 'serve' && complete(path.resolve(__dirname, 'src/assets/classroom'))
        ? 'src/assets/classroom/' : '';
    return {
      base: './',
      server: {
        port: 3000,
        host: 'localhost',
      },
      build: { copyPublicDir: false },
      plugins: [react(), {
        name: 'exclude-private-album',
        apply: 'build',
        generateBundle() {
          for (const file of readdirSync(assets, { recursive: true, encoding: 'utf8' })) {
            const name = file.split(path.sep).join('/');
            if (name === 'album-local' || name.startsWith('album-local/')) continue;
            const src = path.join(assets, file);
            if (statSync(src).isFile()) {
              this.emitFile({ type: 'asset', fileName: name, source: readFileSync(src) });
            }
          }
        }
      }],
      define: {
        'import.meta.env.ALBUM_PHOTOS': JSON.stringify(album ? photos.map(name => album + name) : [])
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
