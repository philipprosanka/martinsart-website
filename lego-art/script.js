// MartinsArt: interactions and transitions
document.addEventListener('DOMContentLoaded', function () {
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

	const heroSection = document.querySelector('.hero');
	const nav = document.querySelector('.nav');
	const progress = document.querySelector('.scroll-progress');
	const modal = document.getElementById('imageModal');
	const modalImage = document.getElementById('modalImage');
	const modalTitle = document.getElementById('modalTitle');
	const modalPrice = document.getElementById('modalPrice');
	const modalDescription = document.getElementById('modalDescription');
	const modalClose = modal.querySelector('.modal-close');
	const cards = Array.from(document.querySelectorAll('.card'));

	// ---------- hero headline: split words for the reveal (text stays identical) ----------
	const h1 = heroSection && heroSection.querySelector('h1');
	if (h1 && !reduceMotion) {
		const words = h1.textContent.trim().split(/\s+/);
		h1.setAttribute('aria-label', h1.textContent.trim());
		h1.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${escapeHtml(w)}</span></span>`).join(' ');
	}

	// ---------- larger image variant for the modal (same picture, only a bigger size) ----------
	const bigger = (url) => url ? url.replace(/\/w_\d+\//, '/w_1600/') : url;

	// ---------- cards: keyboard access, tilt with glare ----------
	cards.forEach(card => {
		card.setAttribute('tabindex', '0');
		card.setAttribute('role', 'button');
		card.addEventListener('keydown', e => {
			if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(card); }
		});
		card.addEventListener('click', () => openModal(card));

		if (finePointer && !reduceMotion) {
			let raf = 0;
			card.addEventListener('pointermove', e => {
				const r = card.getBoundingClientRect();
				const x = (e.clientX - r.left) / r.width;
				const y = (e.clientY - r.top) / r.height;
				cancelAnimationFrame(raf);
				raf = requestAnimationFrame(() => {
					card.style.setProperty('--mouse-x', (x * 100).toFixed(1) + '%');
					card.style.setProperty('--mouse-y', (y * 100).toFixed(1) + '%');
					card.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
					card.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
				});
			});
			card.addEventListener('pointerleave', () => {
				cancelAnimationFrame(raf);
				card.style.setProperty('--rx', '0deg');
				card.style.setProperty('--ry', '0deg');
			});
		}
	});

	// ---------- modal ----------
	let lastCard = null;
	let lastFocus = null;

	function fillModal(card) {
		const imagesAttr = card.getAttribute('data-images');
		let images = imagesAttr ? imagesAttr.split(',').map(s => s.trim()).filter(Boolean) : [];
		const imgEl = card.querySelector('img');
		const cardSrc = imgEl ? (imgEl.currentSrc || imgEl.getAttribute('src')) : '';
		if (!images.length && imgEl) images = [bigger(imgEl.getAttribute('src'))];

		const title = card.querySelector('h2')?.textContent || '';
		const price = card.querySelector('.price')?.textContent || '';
		const description = card.querySelector('.description')?.textContent || '';
		const details = card.getAttribute('data-details') || '';

		modalImage.alt = imgEl?.alt || title;
		// show the already loaded card image right away, then swap to the sharper size
		if (cardSrc) modalImage.src = cardSrc;
		const target = images[0];
		if (target && target !== cardSrc) {
			const pre = new Image();
			pre.onload = () => { if (lastCard === card) modalImage.src = target; };
			pre.src = target;
		}
		modalImage.onerror = () => { if (cardSrc && modalImage.src !== cardSrc) modalImage.src = cardSrc; };

		modalTitle.textContent = title;
		modalPrice.textContent = price;
		modal.style.setProperty('--modal-cat', card.dataset.category === 'regensburg' ? 'var(--red)' : 'var(--blue)');
		if (details) {
			modalDescription.innerHTML = (description ? escapeHtml(description) + '<br><br>' : '') + details;
		} else {
			modalDescription.textContent = description || '';
		}
		const mc = modal.querySelector('.modal-content');
		if (mc) mc.scrollTop = 0;
	}

	function openModal(card) {
		lastCard = card;
		lastFocus = document.activeElement;
		const cardImg = card.querySelector('img');
		const show = () => {
			fillModal(card);
			modal.classList.add('active');
			document.body.style.overflow = 'hidden';
		};
		// shared element transition: the card image grows into the modal image
		if (document.startViewTransition && !reduceMotion && cardImg) {
			cardImg.style.viewTransitionName = 'artwork';
			const vt = document.startViewTransition(() => {
				cardImg.style.viewTransitionName = '';
				modalImage.style.viewTransitionName = 'artwork';
				show();
			});
			vt.finished.finally(() => { modalImage.style.viewTransitionName = ''; modalClose.focus({ preventScroll: true }); });
		} else {
			show();
			modalClose.focus({ preventScroll: true });
		}
	}

	function closeModal() {
		if (!modal.classList.contains('active')) return;
		const cardImg = lastCard && lastCard.querySelector('img');
		const hide = () => {
			modal.classList.remove('active');
			document.body.style.overflow = '';
		};
		const visible = cardImg && cardImg.getBoundingClientRect().bottom > 0 && cardImg.getBoundingClientRect().top < innerHeight;
		if (document.startViewTransition && !reduceMotion && visible) {
			modalImage.style.viewTransitionName = 'artwork';
			const vt = document.startViewTransition(() => {
				modalImage.style.viewTransitionName = '';
				cardImg.style.viewTransitionName = 'artwork';
				hide();
			});
			vt.finished.finally(() => { cardImg.style.viewTransitionName = ''; modalImage.removeAttribute('src'); });
		} else {
			hide();
			setTimeout(() => modalImage.removeAttribute('src'), 450);
		}
		if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
	}

	modalClose.addEventListener('click', closeModal);
	modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
	document.addEventListener('keydown', e => {
		if (e.key !== 'Escape') return;
		if (modal.classList.contains('active')) closeModal();
		document.querySelectorAll('#impressumModal.active, #datenschutzModal.active').forEach(m => m.classList.remove('active'));
	});

	function escapeHtml(str) {
		return String(str).replace(/[&<>"'`=\/]/g, s => ({
			'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '/': '&#x2F;', '`': '&#x60;', '=': '&#x3D;'
		})[s]);
	}

	// ---------- filter: sliding indicator + animated reflow ----------
	const tabs = document.querySelector('.filter-tabs');
	const indicator = tabs && tabs.querySelector('.filter-indicator');
	const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));

	function moveIndicator(btn) {
		if (!indicator || !btn) return;
		indicator.style.width = btn.offsetWidth + 'px';
		indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
	}
	moveIndicator(filterBtns.find(b => b.classList.contains('active')) || filterBtns[0]);
	window.addEventListener('resize', () => moveIndicator(filterBtns.find(b => b.classList.contains('active'))));
	if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(filterBtns.find(b => b.classList.contains('active'))));

	function applyFilter(filter) {
		heroSection.classList.toggle('regensburg-active', filter === 'regensburg');
		cards.forEach(card => {
			const show = filter === 'all' || card.getAttribute('data-category') === filter;
			card.classList.toggle('hidden', !show);
			if (show) { card.classList.remove('pre'); card.classList.add('in'); }
		});
	}

	filterBtns.forEach(btn => {
		btn.addEventListener('click', () => {
			const filter = btn.getAttribute('data-filter');
			filterBtns.forEach(b => b.classList.toggle('active', b === btn));
			moveIndicator(btn);

			if (document.startViewTransition && !reduceMotion) {
				// give every visible card its own name so the grid reflows smoothly
				cards.forEach((c, i) => { c.style.viewTransitionName = c.classList.contains('hidden') ? '' : 'card-' + i; });
				const vt = document.startViewTransition(() => {
					applyFilter(filter);
					cards.forEach((c, i) => { c.style.viewTransitionName = c.classList.contains('hidden') ? '' : 'card-' + i; });
				});
				vt.finished.finally(() => cards.forEach(c => { c.style.viewTransitionName = ''; }));
			} else {
				applyFilter(filter);
			}
		});
	});

	// ---------- masonry layout (order stays left to right) ----------
	const gallery = document.querySelector('.gallery');
	function layoutMasonry() {
		if (!gallery) return;
		const gap = parseFloat(getComputedStyle(gallery).columnGap) || 32;
		cards.forEach(card => {
			if (card.classList.contains('hidden')) return;
			card.style.setProperty('--span', Math.ceil((card.offsetHeight + gap) / 4));
		});
	}
	if (gallery) {
		gallery.classList.add('masonry');
		layoutMasonry();
		gallery.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', layoutMasonry); });
		window.addEventListener('load', layoutMasonry);
		let rt = 0;
		window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layoutMasonry, 120); });
		if ('ResizeObserver' in window) {
			const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(layoutMasonry, 60); });
			cards.forEach(c => ro.observe(c));
		}
	}

	// ---------- scroll reveals ----------
	if (!reduceMotion && 'IntersectionObserver' in window) {
		cards.forEach(c => c.classList.add('pre'));
		const io = new IntersectionObserver(entries => {
			const batch = entries.filter(e => e.isIntersecting).map(e => e.target);
			batch.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
			batch.forEach((el, i) => {
				el.style.setProperty('--d', (i * 0.08) + 's');
				el.classList.add('in');
				el.classList.remove('pre');
				io.unobserve(el);
				if (el.classList.contains('card')) setTimeout(() => el.style.removeProperty('--d'), 1200 + i * 80);
			});
		}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
		cards.forEach(c => io.observe(c));
		document.querySelectorAll('.reveal').forEach(el => io.observe(el));
		document.querySelectorAll('.info-item').forEach((el, i) => el.style.setProperty('--d', (0.25 + i * 0.09) + 's'));
	} else {
		document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
	}

	// ---------- smooth scroll for in-page links ----------
	document.querySelectorAll('a[href^="#"]').forEach(anchor => {
		anchor.addEventListener('click', function (e) {
			const target = document.querySelector(this.getAttribute('href'));
			if (target) {
				e.preventDefault();
				target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
			}
		});
	});

	// ---------- active nav link ----------
	const navLinks = Array.from(document.querySelectorAll('.nav-link'));
	const sections = navLinks.map(l => document.querySelector(l.getAttribute('href'))).filter(Boolean);
	if ('IntersectionObserver' in window && sections.length) {
		const so = new IntersectionObserver(entries => {
			entries.forEach(en => {
				if (en.isIntersecting) {
					navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
				}
			});
		}, { rootMargin: '-45% 0px -50% 0px' });
		sections.forEach(s => so.observe(s));
	}

	// ---------- scroll driven: nav state, progress bar, parallax ----------
	const heroBg = document.querySelector('.hero-bg');
	const heroInner = heroSection && heroSection.querySelector('.container');
	const aboutBg = document.querySelector('.about-background-overlay');
	const aboutSec = document.querySelector('.about-section');
	let ticking = false;
	function onScroll() {
		const y = window.scrollY;
		const max = document.documentElement.scrollHeight - innerHeight;
		if (progress) progress.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
		if (nav) nav.classList.toggle('scrolled', y > 40);
		if (!reduceMotion) {
			const h = heroSection.offsetHeight;
			if (y < h) {
				if (heroBg) heroBg.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
				if (heroInner) {
					heroInner.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
					heroInner.style.opacity = Math.max(0, 1 - y / (h * 0.85)).toFixed(3);
				}
			}
			if (aboutBg && aboutSec) {
				const r = aboutSec.getBoundingClientRect();
				if (r.bottom > 0 && r.top < innerHeight) {
					const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
					aboutBg.style.transform = `translate3d(0, ${(p * -60).toFixed(1)}px, 0)`;
				}
			}
		}
		ticking = false;
	}
	window.addEventListener('scroll', () => {
		if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
	}, { passive: true });
	onScroll();

	// Scroll to home after form submission (from URL hash)
	if (window.location.hash === '#home') {
		setTimeout(() => {
			const homeSection = document.getElementById('home');
			if (homeSection) homeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}, 100);
	}

	// ---------- Web3Forms submission (unchanged logic) ----------
	const contactForm = document.getElementById('contactForm');
	if (contactForm) {
		contactForm.addEventListener('submit', async function (e) {
			e.preventDefault();

			const submitButton = this.querySelector('.btn-primary');
			const buttonText = submitButton.querySelector('.button-text');
			const originalText = buttonText.textContent;

			submitButton.disabled = true;
			buttonText.textContent = 'Wird gesendet...';

			const formData = new FormData(contactForm);
			const object = Object.fromEntries(formData);
			const json = JSON.stringify(object);

			try {
				const response = await fetch('https://api.web3forms.com/submit', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
					body: json
				});
				const result = await response.json();

				if (result.success) {
					buttonText.textContent = '✓ Gesendet!';
					contactForm.reset();
					setTimeout(() => {
						const homeSection = document.getElementById('home');
						if (homeSection) homeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
						buttonText.textContent = originalText;
						submitButton.disabled = false;
					}, 1500);
				} else {
					throw new Error(result.message || 'Fehler beim Senden');
				}
			} catch (error) {
				console.error('Error:', error);
				buttonText.textContent = '✗ Fehler - Bitte erneut versuchen';
				setTimeout(() => {
					buttonText.textContent = originalText;
					submitButton.disabled = false;
				}, 3000);
			}
		});
	}

	// Preload first modal image from data-images to speed up opening
	document.querySelectorAll('.card[data-images]').forEach(card => {
		const first = (card.getAttribute('data-images') || '').split(',').map(s => s.trim()).find(Boolean);
		if (first) { const im = new Image(); im.src = first; }
	});
});
