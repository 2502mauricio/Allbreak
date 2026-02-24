// --- State Management ---
let closet = JSON.parse(localStorage.getItem('allbreakCloset')) || [];

const saveToLocal = () => {
    localStorage.setItem('allbreakCloset', JSON.stringify(closet));
};

// --- DOM Elements ---
const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item');
const closetContainer = document.getElementById('closet-container');
const outfitContainer = document.getElementById('outfit-container');
const outfitResult = document.getElementById('outfit-result');
const outfitEmpty = document.getElementById('outfit-empty');
const addForm = document.getElementById('add-garment-form');

// --- Navigation Logic ---
const switchView = (viewId) => {
    views.forEach(view => {
        view.classList.add('hidden');
        if (view.id === `view-${viewId}`) {
            view.classList.remove('hidden');
        }
    });
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.view === viewId) {
            item.classList.add('active');
        }
    });
};

navItems.forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
});

// --- Image Handling ---
const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
};

// --- CRUD Operations ---
const renderCloset = () => {
    const categoryFilter = document.getElementById('filter-category').value;
    const styleFilter = document.getElementById('filter-style').value;

    closetContainer.innerHTML = '';

    const filtered = closet.filter(item => {
        const catMatch = categoryFilter === 'All' || item.category === categoryFilter;
        const styleMatch = styleFilter === 'All' || item.style === styleFilter;
        return catMatch && styleMatch;
    });

    if (filtered.length === 0) {
        closetContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No hay prendas aún.</p>';
        return;
    }

    filtered.forEach((item, index) => {
        const el = document.createElement('div');
        el.className = 'clothing-item animate-fade';
        el.innerHTML = `
            <button class="delete-btn" onclick="deleteItem(${index})"><i class="fas fa-times"></i></button>
            <img src="${item.image}" alt="${item.name}">
            <div class="clothing-info">
                <div class="clothing-name">${item.name}</div>
                <div class="clothing-tag">${item.category} • ${item.style}</div>
            </div>
        `;
        closetContainer.appendChild(el);
    });
};

window.deleteItem = (index) => {
    if (confirm('¿Eliminar esta prenda?')) {
        closet.splice(index, 1);
        saveToLocal();
        renderCloset();
    }
};

addForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('g-name').value;
    const category = document.getElementById('g-category').value;
    const type = document.getElementById('g-type').value;
    const style = document.getElementById('g-style').value;
    const season = document.getElementById('g-season').value;
    const color = document.getElementById('g-color').value;
    const imageFile = document.getElementById('g-image').files[0];

    try {
        const imageBase64 = await fileToBase64(imageFile);

        const newItem = {
            name, category, type, style, season, color,
            image: imageBase64,
            createdAt: new Date().toISOString()
        };

        closet.push(newItem);
        saveToLocal();
        addForm.reset();
        alert('¡Prenda guardada con éxito!');
        renderCloset();
        switchView('closet');
    } catch (err) {
        console.error(err);
        alert('Error al procesar la imagen.');
    }
});

// --- Recommendation Engine ---
const generateOutfit = () => {
    const occasion = document.getElementById('filter-occasion').value;
    const weather = document.getElementById('filter-weather').value;

    // Rules:
    // 1. Filter by occasion style (if Formal, only Formal. Else, try to match or allow Casual).
    // 2. Filter by weather season (Cold -> Winter, Warm -> Summer).

    const candidates = closet.filter(item => {
        // Style Logic
        let styleMatch = true;
        if (occasion === 'Trabajo/Formal') styleMatch = item.style === 'Formal' || item.style === 'Casual';
        if (occasion === 'Deporte') styleMatch = item.style === 'Deportivo';

        // Weather Logic
        let seasonMatch = true;
        if (weather === 'Frío' || weather === 'Lluvioso') {
            seasonMatch = item.season !== 'Verano';
        } else if (weather === 'Cálido') {
            seasonMatch = item.season !== 'Invierno';
        }

        return styleMatch && seasonMatch;
    });

    const tops = candidates.filter(i => i.category === 'Parte superior');
    const bottoms = candidates.filter(i => i.category === 'Parte inferior');
    const shoes = candidates.filter(i => i.category === 'Calzado');
    const accessories = candidates.filter(i => i.category === 'Accesorios');

    if (tops.length === 0 || bottoms.length === 0 || shoes.length === 0) {
        outfitResult.classList.remove('hidden');
        outfitContainer.innerHTML = '';
        outfitEmpty.classList.remove('hidden');
        return;
    }

    const randomPick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const selectedOutfit = [
        randomPick(tops),
        randomPick(bottoms),
        randomPick(shoes)
    ];

    if (accessories.length > 0 && Math.random() > 0.5) {
        selectedOutfit.push(randomPick(accessories));
    }

    outfitEmpty.classList.add('hidden');
    outfitContainer.innerHTML = '';

    selectedOutfit.forEach(item => {
        const el = document.createElement('div');
        el.className = 'outfit-item animate-fade';
        el.innerHTML = `
            <img src="${item.image}" alt="${item.name}">
            <div class="label">${item.category}</div>
            <div style="font-size: 0.7rem; font-weight: 700;">${item.name}</div>
        `;
        outfitContainer.appendChild(el);
    });

    outfitResult.classList.remove('hidden');
};

document.getElementById('btn-generate-outfit').addEventListener('click', generateOutfit);
document.getElementById('filter-category').addEventListener('change', renderCloset);
document.getElementById('filter-style').addEventListener('change', renderCloset);

// --- PWA Registration ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW Registered', reg))
            .catch(err => console.error('SW Error', err));
    });
}

// Initial Render
renderCloset();
