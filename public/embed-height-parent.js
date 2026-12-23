(function () {
  if (window.__linhcoachEmbeddedPageResizer) return;
  window.__linhcoachEmbeddedPageResizer = true;

  var trustedOrigin = 'https://duhocbenvung.linhcoach-eqstrength.com';

  window.addEventListener('message', function (event) {
    if (event.origin !== trustedOrigin || !event.data || event.data.type !== 'linhcoach:height') return;

    var frames = document.querySelectorAll('iframe.linhcoach-portal-frame');
    var frame = Array.from(frames).find(function (item) {
      return item.contentWindow === event.source;
    });
    if (!frame) return;

    var height = Math.ceil(Number(event.data.height) || 0);
    if (height < 480 || height > 12000) return;

    frame.style.display = 'block';
    frame.style.width = '100%';
    frame.style.height = height + 'px';
    frame.style.maxHeight = 'none';

    var shell = frame.closest('.linhcoach-portal-shell');
    if (shell) {
      shell.style.height = 'auto';
      shell.style.minHeight = '0';
      shell.style.overflow = 'visible';
    }
  });
})();
