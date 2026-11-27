# strangersTOfriends — A Little Unexpected Journey

An interactive, responsive 5-page digital story built for **Varshaa** using HTML5, CSS3, Vanilla JavaScript, Three.js, GSAP, Canvas API, Lucide icons, and Vite.

---

## Pages Included

1. `index.html` — **Hey, Varshaa...** (3-second full-screen cover intro + welcome editorial)
2. `garden.html` — **The Tiny Magical Garden** (Three.js 3D garden with floating bloom popups + unlockable special flower)
3. `gallery.html` — **The Art Gallery: The Broken Masterpiece** (12-piece interactive puzzle with drag-and-drop, rotation, hints, confetti reveal, plus hidden creator setup at `gallery.html?creator=1`)
4. `compliments.html` — **Case Investigation** (One-screen-at-a-time hidden compliment & flirting investigation)
5. `letter.html` — **The Final Letter** (Botanical floral envelope cover with clickable corner heart & animated closing letter)

---

## Beginner-Friendly Windows Setup Guide

### 1. Install Node.js (if you don't have it yet)
1. Go to [https://nodejs.org](https://nodejs.org) in your browser.
2. Download the **LTS (Long Term Support)** version for Windows.
3. Run the installer and click **Next** until finished (keep default options checked).
4. Verify installation by opening **Command Prompt** or **PowerShell** and typing:
   ```powershell
   node -v
   npm -v
   ```

### 2. Open the Project Folder
1. If you downloaded the ZIP archive, right-click `strangersTOfriends.zip` and choose **Extract All...**.
2. Open the extracted `strangersTOfriends` folder.
3. Click the address bar at the top of File Explorer, type `powershell`, and press **Enter** (or open VS Code → `File` → `Open Folder...` → select `strangersTOfriends`).

### 3. Install Dependencies
Run this command once inside the project folder:
```powershell
npm install
```

### 4. Start the Website Locally
Run:
```powershell
npm run dev
```

### 5. Open the Local URL
Look at the terminal output — you will see a link like:
```
http://localhost:5173/
```
Hold `Ctrl` and click the link (or paste `http://localhost:5173/` into Chrome/Edge).
To test on your phone on the **same Wi-Fi**, Vite also prints a `Network:` link (e.g. `http://192.168.x.x:5173/`).

---

## How to Customize Text and Images

### Changing the 4 Illustration Images
Replace any of these files inside `assets/images/` (keep the exact same filenames):
- `assets/images/welcome-art.jpg` — Welcome page botanical frame (your `1000053649.jpg`)
- `assets/images/magical-garden-reference.jpg` — Garden reference & non-WebGL fallback (`1000053632.jpg`)
- `assets/images/gallery-masterpiece.jpg` — Art gallery 12-piece puzzle artwork (or open `http://localhost:5173/gallery.html?creator=1` on your laptop to upload, crop, and save any JPG/JPEG/PNG/WebP image directly!)
- `assets/images/final-envelope.jpg` — Final letter envelope illustration (`1000053538.jpg`)

> Note: If your original phone screenshots contain black bars at the top/bottom, crop out only the black bars using Windows Photos before saving into `assets/images/`.

### Changing Any Copy / Messages
- **Welcome text**: Edit [index.html](index.html)
- **Garden Hinglish messages**: Edit `itemsData` inside [js/garden.js](js/garden.js)
- **Gallery challenges**: Edit `challenges` inside [js/gallery.js](js/gallery.js)
- **Compliments**: Edit `COMPLIMENTS` inside [js/compliments.js](js/compliments.js)
- **Flirt scenarios & reactions**: Edit [js/flirt.js](js/flirt.js)
- **Time Capsule cards**: Edit [timecapsule.html](timecapsule.html)
- **Final Letter text**: Edit `.letter-body` inside [letter.html](letter.html)

---

## How to Share This Website Remotely (Free & Easy)

1. Build the production version:
   ```powershell
   npm run build
   ```
   This creates a ready-to-host `dist/` folder containing all optimized HTML, CSS, JS, and images.

2. **Option A — Netlify Drop (Fastest, no Git needed)**:
   - Go to [https://app.netlify.com/drop](https://app.netlify.com/drop)
   - Drag and drop the `dist` folder onto the page.
   - Copy the live URL (e.g. `https://your-link.netlify.app`) and send it to Varshaa!

3. **Option B — Vercel**:
   - Install Vercel CLI (`npm i -g vercel`) and run `vercel --prod`, or push the repository to GitHub and import it on [https://vercel.com](https://vercel.com) (Build Command: `npm run build`, Output Directory: `dist`).
