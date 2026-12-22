// Drawn stand-ins for photos, so a judge can try the app without taking any.
const wrap = (b) => `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">${b}</svg>`;
const room = (wall, floor) => `<rect width="640" height="480" fill="${wall}"/><path d="M0 330h640v150H0z" fill="${floor}"/><path d="M0 322h640v10H0z" fill="#fff" opacity=".55"/>`;
export const PICTURES = {
  made: { label: 'Made bed', sees: 'a made bed', svg: wrap(`${room('#c9b79c', '#7b5a3e')}
    <path d="M430 40h150v150H430z" fill="#eaf4fb"/><path d="M430 40h150v150H430zM505 40v150M430 115h150" fill="none" stroke="#fff" stroke-width="9"/>
    <rect x="60" y="150" width="30" height="250" rx="8" fill="#4b3323"/><rect x="60" y="170" width="150" height="120" rx="14" fill="#5f4330"/>
    <path d="M84 270h452a26 26 0 0 1 26 26v84H84z" fill="#fff"/><path d="M212 262h318a34 34 0 0 1 34 34v92H212z" fill="#2f6db3"/><path d="M212 262h46v126h-46z" fill="#a9d1f3"/>
    <path d="M212 356h352v32H212z" fill="#24588f"/><rect x="98" y="232" width="106" height="52" rx="22" fill="#f6f1e6"/><path d="M98 262q52 20 106 0v0a22 22 0 0 1-22 22h-62a22 22 0 0 1-22-22z" fill="#ddd3bf"/>
    <path d="M90 388h16v40H90zM540 388h16v40h-16z" fill="#4b3323"/>`) },
  messy: { label: 'Messy floor', sees: 'clothes on a floor', svg: wrap(`${room('#a7b2bd', '#8a6b4f')}
    <path d="M70 400q30-90 110-70 60-50 120 10 60 20 40 80-120 40-270-20z" fill="#b23b3b"/><path d="M150 350q50 40 120 0 20 40-20 70-70 10-110-10z" fill="#8c2a2a"/>
    <path d="M360 420q10-70 90-60 80-20 110 40 10 40-40 50-110 10-160-30z" fill="#3f5d49"/><path d="M400 380q60 30 120 6l10 40q-70 20-130-6z" fill="#2f4737"/>
    <path d="M250 440q40-30 96-10l-8 34q-50 6-88-24z" fill="#f0e6d2"/><rect x="470" y="210" width="120" height="124" rx="6" fill="#5f4330"/><path d="M484 226h92v40h-92zM484 280h92v40h-92z" fill="#7a5942"/><path d="M500 210q-6-50 30-60 30 14 24 60z" fill="#e0c14b"/>`) },
  feet: { label: 'Feet on the floor', sees: 'two feet on a floor', svg: wrap(`<rect width="640" height="480" fill="#a97d55"/><path d="M0 0h640v480H0zM0 96h640M0 192h640M0 288h640M0 384h640" fill="none" stroke="#8a6241" stroke-width="5"/><path d="M150 0v96M430 96v96M240 192v96M520 288v96M110 384v96" stroke="#8a6241" stroke-width="5"/>
    <path d="M176 480l14-190h96l10 190zM344 480l10-190h96l14 190z" fill="#33475e"/><path d="M176 480l5-70h110l4 70zM344 480l4-70h111l5 70z" fill="#27394d"/>
    <path d="M186 300q-14-120 30-150 50-14 66 30 14 60 4 120z" fill="#f4f4f0"/><path d="M454 300q14-120-30-150-50-14-66 30-14 60-4 120z" fill="#f4f4f0"/><path d="M196 176q24-34 76-8M444 176q-24-34-76-8" stroke="#e2574c" stroke-width="12" fill="none"/><path d="M186 270h100v26H186zM354 270h100v26H354z" fill="#d9d9d2"/>`) },
  desk: { label: 'Clear desk', sees: 'a clear desk', svg: wrap(`<rect width="640" height="480" fill="#d8cfe0"/><path d="M0 250h640v36H0z" fill="#8f6844"/><path d="M0 286h640v194H0z" fill="#c4b8cf"/><path d="M40 286h34v194H40zM566 286h34v194h-34z" fill="#6f4f33"/><path d="M420 250l24-150 70-34 14 26-60 30-20 128z" fill="#2b4a6b"/><path d="M490 50l70 50-40 40-56-46z" fill="#ffc400"/><rect x="90" y="190" width="150" height="20" fill="#b23b3b"/><rect x="100" y="210" width="150" height="20" fill="#2f6db3"/><rect x="84" y="230" width="160" height="20" fill="#3f5d49"/>`) },
};
