const deferredVideos = document.querySelectorAll('video[data-src]');
const activateVideo = (video) => {
    if (!(video instanceof HTMLVideoElement) || video.src) {
        return;
    }

    video.src = video.dataset.src || '';
    video.removeAttribute('data-src');
    video.load();
};

if (deferredVideos.length) {
    if ('IntersectionObserver' in window) {
        const mediaObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) {
                    return;
                }

                activateVideo(entry.target);
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '320px 0px' });

        deferredVideos.forEach((video) => mediaObserver.observe(video));
    } else {
        deferredVideos.forEach(activateVideo);
    }
}

const deckFrames = document.querySelectorAll('.project-deck iframe');
if (deckFrames.length && 'IntersectionObserver' in window) {
    const notifyDeckVisibility = (frame, visible) => {
        frame.dataset.deckVisible = visible ? 'true' : 'false';
        frame.contentWindow?.postMessage({
            type: 'aster-deck-visibility',
            visible
        }, window.location.origin);
    };
    const deckObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            const frame = entry.target;
            if (!(frame instanceof HTMLIFrameElement)) {
                return;
            }

            notifyDeckVisibility(frame, entry.isIntersecting && entry.intersectionRatio >= 0.2);
        });
    }, { threshold: [0, 0.2, 0.6] });

    deckFrames.forEach((frame) => {
        frame.addEventListener('load', () => {
            notifyDeckVisibility(frame, frame.dataset.deckVisible === 'true');
        });
        deckObserver.observe(frame);
    });
}
