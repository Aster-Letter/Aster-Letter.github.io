document.querySelectorAll('.media-card-image img').forEach((image) => {
    const fallback = () => {
        const imageLink = image.closest('.media-card-image');
        const card = image.closest('.media-card');
        if (card) {
            card.classList.add('media-card-text-only', 'media-card-fallback');
        }
        if (imageLink) {
            imageLink.remove();
        }
    };
    if (image.complete && !image.naturalWidth) fallback();
    else image.addEventListener('error', fallback, { once: true });
});

const xEmbedCards = document.querySelectorAll('.x-embed-card .twitter-tweet');
if (xEmbedCards.length) {
    const markXEmbedFailed = () => {
        document.querySelectorAll('.x-embed-card').forEach((card) => {
            card.classList.add('media-card-fallback');
        });
    };

    if (window.twttr && window.twttr.widgets) {
        window.twttr.widgets.load();
    } else {
        const script = document.createElement('script');
        script.src = 'https://platform.twitter.com/widgets.js';
        script.async = true;
        script.addEventListener('load', () => {
            if (window.twttr && window.twttr.widgets) {
                window.twttr.widgets.load();
            }
        }, { once: true });
        script.addEventListener('error', markXEmbedFailed, { once: true });
        document.head.appendChild(script);
    }
}
