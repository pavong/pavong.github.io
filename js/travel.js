document.addEventListener('DOMContentLoaded', () => {
    const contentPanel = document.getElementById('content-panel');
    const mapHost = document.getElementById('world-map-svg');
    let countries = null;

    // Include circles here too — tiny countries (Singapore, Pitcairn,
    // French Polynesia, Monaco, Vatican, etc.) are marked with a small
    // <circle> in addition to their (often sub-pixel) landmass <path>.
    function getMapTargets() {
        const svgRoot = mapHost ? mapHost.querySelector('svg') : null;
        return svgRoot ? Array.from(svgRoot.querySelectorAll('path, circle')) : [];
    }

    function getCountryCode(el) {
        // Walk from the clicked element upward. At each level, check class
        // tokens right-to-left (most specific codes are listed last — e.g.
        // Western Sahara's overlay is class="limitxx ma eh xz": "xz" is
        // checked first, falls through to "eh", which is what we want).
        // Also check the element's own id, since some countries (Namibia)
        // aren't wrapped in a <g> at all — the code lives right on the path.
        let node = el;
        while (node && node !== mapHost) {
            const classes = (node.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean);
            for (let i = classes.length - 1; i >= 0; i--) {
                const code = classes[i].toUpperCase();
                if (countries && countries[code]) return code;
            }
            const ownId = (node.id || '').toUpperCase();
            if (countries && countries[ownId]) return ownId;
            node = node.parentElement;
        }
        return null;
    }

    function renderCountryDetails(country) {
        const photos = Array.isArray(country.photos) ? country.photos : [];
        const photoMarkup = photos.length
            ? `<div class="photo-grid">${photos.map((src) => `<img src="${src}" alt="${country.name} photo">`).join('')}</div>`
            : '<p class="empty-state">No photos</p>';

        contentPanel.innerHTML = `
            <div class="travel-detail-card">
                <h2>${country.name}</h2>
                <p class="intro">${country.blurb || 'More travel notes coming soon.'}</p>
                ${photoMarkup}
            </div>
        `;
    }

    function showNotVisitedState() {
        contentPanel.innerHTML = `
            <div class="travel-detail-card">
                <h2>Not yet visited</h2>
                <p class="intro">Haven't been yet!</p>
            </div>
        `;
    }

    function applyVisitedCountries() {
        if (!countries) return;
        // Resolve and color every path/circle individually, rather than
        // marking a whole group and its descendants — that's what let
        // French Guiana/Western Sahara inherit their parent country's color.
        getMapTargets().forEach((el) => {
            const code = getCountryCode(el);
            if (code && countries[code] && countries[code].visited) {
                el.classList.add('visited');
            }
        });
    }

    function attachTargetListeners() {
        getMapTargets().forEach((el) => {
            el.addEventListener('click', () => {
                const code = getCountryCode(el);
                const country = code ? countries[code] : null;
                if (country && country.visited) {
                    renderCountryDetails(country);
                } else {
                    showNotVisitedState();
                }
            });
        });
    }

    Promise.all([
        fetch('images/world-map.svg').then((r) => {
            if (!r.ok) throw new Error('map load failed');
            return r.text();
        }),
        fetch('data/countries.json').then((r) => {
            if (!r.ok) throw new Error('country data load failed');
            return r.json();
        })
    ])
        .then(([svgMarkup, data]) => {
            mapHost.innerHTML = svgMarkup;

            const svgEl = mapHost.querySelector('svg');
            if (svgEl && !svgEl.getAttribute('viewBox')) {
                const w = svgEl.getAttribute('width') || 2754;
                const h = svgEl.getAttribute('height') || 1398;
                svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
                svgEl.removeAttribute('width');
                svgEl.removeAttribute('height');
            }

            countries = data;
            attachTargetListeners();
            applyVisitedCountries();
        })
        .catch((err) => {
            mapHost.innerHTML = '<p class="empty-state">The map could not be loaded.</p>';
            console.error(err);
        });
});