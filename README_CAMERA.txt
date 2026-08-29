ROOFTOP GARDEN LIVE CAMERA PWA

IMPORTANT
The live camera will NOT work if index.html is opened directly from the Files app or as a file:// URL.
Browsers allow getUserMedia() only from a secure context:
- https://your-site...
- http://localhost... (development only)

QUICK DEPLOYMENT
1. Extract this ZIP.
2. Upload all files/folders to an HTTPS web host such as GitHub Pages, Netlify, or Vercel.
3. Open the HTTPS link in Safari/Chrome.
4. Tap "Start camera".
5. Allow camera permission.
6. The camera preview should start immediately.
7. Tap "Load AI detector" to download the zero-shot detector and begin plant annotations.

iPHONE
- Open the deployed HTTPS link in Safari.
- Settings > Safari > Camera may need to be set to Ask/Allow.
- For installation: Safari Share > Add to Home Screen.

NOTE
The current AI detector is a general zero-shot model and requires internet on first load.
For fast, reliable, fully-offline recognition of your specific terrace plants, train/export a compact custom object-detection model and bundle it with the PWA.
