window.HELP_IMPROVE_VIDEOJS = false;

$(document).ready(function() {
    // Check for click events on the navbar burger icon
    $(".navbar-burger").click(function() {
      // Toggle the "is-active" class on both the "navbar-burger" and the "navbar-menu"
      $(".navbar-burger").toggleClass("is-active");
      $(".navbar-menu").toggleClass("is-active");

    });

    // TOC Navigation: Smooth scrolling and active section highlighting
    $('.toc-link').on('click', function(e) {
      e.preventDefault();
      var targetId = $(this).attr('href');
      
      // If href is "#" or empty, scroll to top
      if (targetId === '#' || targetId === '') {
        $('html, body').animate({
          scrollTop: 0
        }, 600);
        return;
      }
      
      var targetElement = $(targetId);
      
      if (targetElement.length) {
        var offset = $('.toc-navbar').outerHeight() + 20;
        $('html, body').animate({
          scrollTop: targetElement.offset().top - offset
        }, 600);
      }
    });

    // Update active TOC link based on scroll position
    function updateActiveTOCLink() {
      var scrollPos = $(window).scrollTop();
      var navbarHeight = $('.toc-navbar').outerHeight();
      var currentSection = '';
      
      // If at the very top, highlight Overview link
      if (scrollPos < navbarHeight + 50) {
        $('.toc-link').removeClass('active');
        $('.toc-link[href="#"]').addClass('active');
        return;
      }
      
      scrollPos += navbarHeight + 100;
      
      // Check all elements with IDs that are in TOC
      $('section[id], div[id]').each(function() {
        var elementTop = $(this).offset().top;
        var elementId = $(this).attr('id');
        
        // Only check if this ID is in our TOC links
        if ($('.toc-link[href="#' + elementId + '"]').length > 0) {
          if (scrollPos >= elementTop) {
            currentSection = elementId;
          }
        }
      });
      
      // Update active class
      $('.toc-link').removeClass('active');
      if (currentSection) {
        $('.toc-link[href="#' + currentSection + '"]').addClass('active');
      }
    }

    // Update on scroll
    $(window).on('scroll', updateActiveTOCLink);
    
    // Update on page load
    updateActiveTOCLink();

    var videoOptions = {
			slidesToScroll: 1,
			slidesToShow: 4,
			loop: true,
			infinite: true,
			autoplay: true,
			autoplaySpeed: 3000,
    }

    var baselineOptions = {
			slidesToScroll: 1,
			slidesToShow: 2,
			loop: true,
			infinite: true,
			autoplay: false,
			autoplaySpeed: 3000,
    }

		// Initialize video carousel with 4 slides
    setTimeout(function() {
      var videoCarouselEl = document.getElementById('video-carousel');
      if (videoCarouselEl) {
        var videoCarousel = bulmaCarousel.attach('#video-carousel', videoOptions);
        console.log('Video carousel initialized:', videoCarousel);
      }
    }, 100);
    
    // Initialize baseline carousel with 2 slides
    setTimeout(function() {
      var baselineCarouselEl = document.getElementById('baseline-carousel');
      if (baselineCarouselEl) {
        var baselineCarousel = bulmaCarousel.attach('#baseline-carousel', baselineOptions);
        console.log('Baseline carousel initialized:', baselineCarousel);
      }
    }, 200);

    bulmaSlider.attach();

});

// Layer chart: draws the per-layer segmentation scores from the table next to it,
// so the table stays the single source of the numbers.
(function() {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var COLORS = ['#257de0', '#f47230'];
  var INK = '#191919', INK_2 = '#666666', GRID = '#e7e7e7', AXIS = '#c2c2c2';
  // Points that carry a printed value: [series index, layer].
  var CALLOUTS = [[0, 4], [1, 4], [1, 9]];

  function el(name, attrs, text) {
    var node = document.createElementNS(SVG_NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function initLayerChart() {
    var host = document.getElementById('layer-chart');
    var table = document.getElementById('layer-chart-table');
    if (!host || !table) return;

    var heads = table.querySelectorAll('thead th');
    var series = [
      { name: heads[1].textContent.trim(), short: host.getAttribute('data-label-1'), values: [] },
      { name: heads[2].textContent.trim(), short: host.getAttribute('data-label-2'), values: [] }
    ];
    var layers = [];
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function(tr) {
      layers.push(parseInt(tr.children[0].textContent, 10));
      series[0].values.push(parseFloat(tr.children[1].textContent));
      series[1].values.push(parseFloat(tr.children[2].textContent));
    });
    var n = layers.length;
    var yMax = 0.8, yTicks = [0, 0.2, 0.4, 0.6, 0.8];
    var active = -1;
    var geom = null;

    var tooltip = document.createElement('div');
    tooltip.className = 'chart-tooltip';
    tooltip.hidden = true;

    function draw() {
      var W = Math.max(280, Math.round(host.clientWidth));
      var H = Math.round(Math.min(380, Math.max(250, W * 0.52)));
      var m = { top: 26, right: 18, bottom: 46, left: 40 };
      var pw = W - m.left - m.right, ph = H - m.top - m.bottom;
      var x = function(i) { return m.left + pw * i / (n - 1); };
      var y = function(v) { return m.top + ph * (1 - v / yMax); };
      geom = { W: W, H: H, m: m, x: x, y: y, pw: pw, ph: ph };

      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'aria-hidden': 'true' });

      yTicks.forEach(function(t) {
        svg.appendChild(el('line', { x1: m.left, x2: W - m.right, y1: y(t), y2: y(t),
          stroke: t === 0 ? AXIS : GRID, 'stroke-width': 1 }));
        svg.appendChild(el('text', { x: m.left - 8, y: y(t) + 4, 'text-anchor': 'end',
          'font-size': 12, fill: INK_2 }, t.toFixed(1)));
      });
      svg.appendChild(el('text', { x: m.left - 30, y: 12, 'font-size': 12, fill: INK_2 }, 'mIoU'));
      layers.forEach(function(l, i) {
        svg.appendChild(el('text', { x: x(i), y: H - m.bottom + 18, 'text-anchor': 'middle',
          'font-size': 12, fill: INK_2 }, String(l)));
      });
      svg.appendChild(el('text', { x: m.left + pw / 2, y: H - 6, 'text-anchor': 'middle',
        'font-size': 12, fill: INK_2 }, 'CLIP layer'));

      series.forEach(function(s, si) {
        var d = s.values.map(function(v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
        svg.appendChild(el('path', { d: d, fill: 'none', stroke: COLORS[si], 'stroke-width': 2,
          'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      });

      // Series names on the plot, in text ink, next to their lines.
      var top = series[0].values;
      svg.appendChild(el('text', { x: x(7.5), y: y(Math.max(top[7], top[8])) - 12, 'text-anchor': 'middle',
        'font-size': 13, 'font-weight': 600, fill: INK }, series[0].short));
      svg.appendChild(el('text', { x: x(4.8), y: y(0.47), 'text-anchor': 'middle',
        'font-size': 13, 'font-weight': 600, fill: INK }, series[1].short));

      CALLOUTS.forEach(function(c) {
        var si = c[0], i = layers.indexOf(c[1]);
        if (i < 0) return;
        var v = series[si].values[i];
        svg.appendChild(el('circle', { cx: x(i), cy: y(v), r: 5, fill: COLORS[si], stroke: '#ffffff', 'stroke-width': 2 }));
        var below = (si === 1 && c[1] === 4);
        svg.appendChild(el('text', { x: x(i) + (below ? 8 : 0), y: y(v) + (below ? 18 : -11),
          'text-anchor': below ? 'start' : 'middle', 'font-size': 12, 'font-weight': 600, fill: INK }, v.toFixed(2)));
      });

      // Hover layer: crosshair and dots, moved by show().
      var hover = el('g', { visibility: 'hidden' });
      hover.appendChild(el('line', { y1: m.top, y2: H - m.bottom, stroke: '#8a8a8a', 'stroke-width': 1 }));
      series.forEach(function(s, si) {
        hover.appendChild(el('circle', { r: 5, fill: COLORS[si], stroke: '#ffffff', 'stroke-width': 2 }));
      });
      svg.appendChild(hover);
      geom.hover = hover;

      host.textContent = '';
      host.appendChild(svg);
      host.appendChild(tooltip);
      if (active >= 0) show(active);
    }

    function show(i) {
      active = i;
      var g = geom, hover = g.hover;
      var cx = g.x(i);
      hover.setAttribute('visibility', 'visible');
      hover.children[0].setAttribute('x1', cx);
      hover.children[0].setAttribute('x2', cx);
      series.forEach(function(s, si) {
        hover.children[si + 1].setAttribute('cx', cx);
        hover.children[si + 1].setAttribute('cy', g.y(s.values[i]));
      });

      tooltip.textContent = '';
      var title = document.createElement('div');
      title.className = 'chart-tooltip-title';
      title.textContent = 'Layer ' + layers[i];
      tooltip.appendChild(title);
      series.forEach(function(s, si) {
        var row = document.createElement('div');
        var key = document.createElement('span');
        key.className = 'chart-key';
        key.style.color = COLORS[si];
        var val = document.createElement('strong');
        val.textContent = s.values[i].toFixed(2);
        row.appendChild(key);
        row.appendChild(val);
        row.appendChild(document.createTextNode(s.short));
        tooltip.appendChild(row);
      });
      tooltip.hidden = false;
      var tw = tooltip.offsetWidth, scale = host.clientWidth / g.W;
      var left = cx * scale + 12;
      if (left + tw > host.clientWidth) left = cx * scale - 12 - tw;
      tooltip.style.left = Math.max(0, left) + 'px';
      // Early layers leave the top of the plot free, later layers the bottom.
      var top = i < 5 ? g.m.top * scale + 4 : (g.H - g.m.bottom) * scale - tooltip.offsetHeight - 8;
      tooltip.style.top = top + 'px';
    }

    function hide() {
      active = -1;
      if (geom && geom.hover) geom.hover.setAttribute('visibility', 'hidden');
      tooltip.hidden = true;
    }

    function nearest(evt) {
      var rect = host.getBoundingClientRect();
      var px = (evt.clientX - rect.left) * geom.W / rect.width;
      var i = Math.round((px - geom.m.left) / geom.pw * (n - 1));
      return Math.max(0, Math.min(n - 1, i));
    }

    host.addEventListener('pointermove', function(evt) { show(nearest(evt)); });
    host.addEventListener('pointerdown', function(evt) { show(nearest(evt)); });
    host.addEventListener('pointerleave', hide);
    host.addEventListener('blur', hide);
    host.addEventListener('focus', function() { if (active < 0) show(4); });
    host.addEventListener('keydown', function(evt) {
      if (evt.key !== 'ArrowLeft' && evt.key !== 'ArrowRight') return;
      evt.preventDefault();
      var i = active < 0 ? 4 : active + (evt.key === 'ArrowRight' ? 1 : -1);
      show(Math.max(0, Math.min(n - 1, i)));
    });

    var timer = null;
    window.addEventListener('resize', function() {
      clearTimeout(timer);
      timer = setTimeout(draw, 120);
    });
    draw();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLayerChart);
  } else {
    initLayerChart();
  }
})();
