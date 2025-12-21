# 🐢 Crossy Turtle - React Version

Game petualangan horizontal yang telah dimigrasikan dari vanilla HTML/CSS/JS ke React + TypeScript + Tailwind CSS.

## 🎮 Tentang Game

Crossy Turtle adalah game di mana pemain mengontrol seekor kura-kura yang harus menyeberang jalan horizontal sambil menghindari kendaraan yang datang dari atas dan bawah. Game ini memiliki sistem score, lives, dan progressive difficulty yang meningkat seiring waktu.

## 🔧 Teknologi yang Digunakan

- **React 19** - Framework UI
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Styling
- **Vite** - Build tool & dev server
- **Canvas API** - Rendering game

## 📁 Struktur Project

```
src/
├── components/
│   ├── Game.tsx          # Komponen utama game dengan canvas dan logic
│   ├── TopBar.tsx        # Menampilkan score dan lives
│   ├── Controls.tsx      # Tombol kontrol (panah)
│   └── GameOverlay.tsx   # Menu utama dan game over screen
├── utils/
│   ├── gameClasses.ts    # Class Turtle, Vehicle, Particle, Animation
│   └── gameHelpers.ts    # Helper functions untuk game logic
├── old game/             # Kode HTML/CSS/JS original (backup)
│   ├── index.html
│   ├── game.js
│   └── style.css
├── App.tsx               # Root component
└── index.css            # Global styles & animations
```

## 🎯 Fitur Game

- ✅ **Smooth Animations** - Gerakan turtle dan kendaraan yang halus
- ✅ **Particle Effects** - Efek visual untuk score dan collision
- ✅ **Progressive Difficulty** - Game semakin sulit seiring score meningkat
- ✅ **Speed Boost System** - Setiap 10 poin, kecepatan game meningkat
- ✅ **Multiple Vehicle Types** - Car dan truck dengan variasi ukuran
- ✅ **Responsive Design** - Menyesuaikan dengan ukuran layar
- ✅ **Keyboard Controls** - Arrow keys atau WASD
- ✅ **Touch Controls** - Tombol on-screen untuk mobile

## 🎮 Cara Bermain

1. Klik tombol **"🚀 Mulai Petualangan"** di menu utama
2. Gunakan **Arrow Keys** atau **WASD** atau **tombol on-screen** untuk menggerakkan turtle
3. Hindari kendaraan yang datang dari atas dan bawah
4. Kumpulkan poin sebanyak mungkin
5. Setiap 10 poin, game akan lebih cepat dan challenging

## 🚀 Menjalankan Project

```bash
# Install dependencies
npm install

# Jalankan development server
npm run dev

# Build untuk production
npm run build

# Preview production build
npm run preview
```

## 🎨 Konversi dari Vanilla JS ke React

### Yang Diubah:

1. **HTML Structure** → **React Components**
   - UI elements dipisah ke komponen TopBar, Controls, GameOverlay
   - Canvas tetap menggunakan Canvas API native

2. **CSS Styles** → **Tailwind CSS**
   - Inline styles dan CSS classes dikonversi ke utility classes
   - Custom animations tetap di `index.css`

3. **Game Logic** → **Organized Structure**
   - Game classes (Turtle, Vehicle, Particle, Animation) dipindah ke `gameClasses.ts`
   - Helper functions dipindah ke `gameHelpers.ts`
   - Game state dikelola dengan React hooks dan refs

4. **DOM Manipulation** → **React State Management**
   - `useState` untuk score, lives, overlay type
   - `useRef` untuk game state yang tidak memicu re-render
   - `useEffect` untuk setup canvas dan event listeners

### Keuntungan Migrasi ke React:

- ✅ **Better Organization** - Kode lebih terstruktur dan modular
- ✅ **Type Safety** - TypeScript mencegah bugs
- ✅ **Reusable Components** - Komponen bisa digunakan ulang
- ✅ **Better Performance** - React optimizes re-renders
- ✅ **Modern Tooling** - Hot reload, better DX dengan Vite
- ✅ **Maintainability** - Lebih mudah di-maintain dan dikembangkan

## 📝 Notes

- File original game ada di folder `src/old game/` sebagai backup
- Game menggunakan `useRef` untuk game state agar performa optimal (tidak trigger re-render setiap frame)
- Canvas di-render dengan `requestAnimationFrame` untuk smooth 60 FPS
- Tailwind v4 menggunakan `@import "tailwindcss"` (bukan `@tailwind` directives)

## 🐛 Known Issues

Tidak ada issue yang diketahui. Jika menemukan bug, silakan laporkan!

## 📜 License

Project ini untuk keperluan pembelajaran dan portfolio.

---

Dibuat dengan ❤️ menggunakan React, TypeScript, dan Tailwind CSS
