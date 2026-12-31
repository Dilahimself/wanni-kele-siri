# GitHub Pages වෙත පළ කිරීම

1. GitHub හි `wanni-kele-siri` නමින් හිස් ගබඩාවක් සාදන්න. README එකතු නොකරන්න. නොමිලේ ගිණුමකින් Pages භාවිතයට ගබඩාව Public විය යුතුයි.
2. ZIP එක දිගහැර, එම ෆෝල්ඩරයේ සිට:
   ```bash
   git init -b main
   git add .
   git commit -m "0.1 පළමු උදෑසන"
   git remote add origin https://github.com/USERNAME/wanni-kele-siri.git
   git push -u origin main
   ```
3. ගබඩාවේ **Settings → Pages → Source → GitHub Actions** තෝරන්න.
4. **Actions** පිටුවේ workflow එක අසාර්ථක වී ඇත්නම් (පියවර 3ට පෙර ධාවනය වූ නිසා) “Re-run all jobs” ඔබන්න.
5. ලිපිනය: `https://USERNAME.github.io/wanni-kele-siri/`

ගබඩාවේ නම වෙනස් වුවත් `vite.config.ts` එය ස්වයංක්‍රීයව හඳුනාගනී. පරීක්ෂණයක් අසමත් වුවහොත් පෙර පිටපත එලෙසම පවතී.
