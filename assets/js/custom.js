(function ($) {
	
	"use strict";

	var headerTicking = false;
	var $headerEl = $('header');
	var $headerTextEl = $('.header-text');
	window.addEventListener('scroll', function() {
	  if (headerTicking) return;
	  headerTicking = true;
	  window.requestAnimationFrame(function() {
	    var scroll = window.pageYOffset || document.documentElement.scrollTop || 0;
	    var box = $headerTextEl.length ? $headerTextEl.height() : 0;
	    var header = $headerEl.length ? $headerEl.height() : 0;
	    if (box > 0 && scroll >= box - header) {
	      $headerEl.addClass('background-header');
	    } else {
	      $headerEl.removeClass('background-header');
	    }
	    headerTicking = false;
	  });
	}, { passive: true });

	var $grid = null;
	if ($.fn.isotope && $('.grid').length) {
	  $grid = $('.grid').isotope({
	    itemSelector: '.all',
	    layoutMode: 'fitRows',
	    percentPosition: true
	  });

	  $('.filters ul li').click(function() {
	    $('.filters ul li').removeClass('active');
	    $(this).addClass('active');
	    var data = $(this).attr('data-filter');
	    $grid.isotope({ filter: data });
	  });
	}


	const Accordion = {
	  settings: {
	    // Expand the first item by default
	    first_expanded: false,
	    // Allow items to be toggled independently
	    toggle: false
	  },

	  openAccordion: function(toggle, content) {
	    if (content.children.length) {
	      toggle.classList.add("is-open");
	      let final_height = Math.floor(content.children[0].offsetHeight);
	      content.style.height = final_height + "px";
	    }
	  },

	  closeAccordion: function(toggle, content) {
	    toggle.classList.remove("is-open");
	    content.style.height = 0;
	  },

	  init: function(el) {
	    const _this = this;

	    // Override default settings with classes
	    let is_first_expanded = _this.settings.first_expanded;
	    if (el.classList.contains("is-first-expanded")) is_first_expanded = true;
	    let is_toggle = _this.settings.toggle;
	    if (el.classList.contains("is-toggle")) is_toggle = true;

	    // Loop through the accordion's sections and set up the click behavior
	    const sections = el.getElementsByClassName("accordion");
	    const all_toggles = el.getElementsByClassName("accordion-head");
	    const all_contents = el.getElementsByClassName("accordion-body");
	    for (let i = 0; i < sections.length; i++) {
	      const section = sections[i];
	      const toggle = all_toggles[i];
	      const content = all_contents[i];

	      // Click behavior
	      toggle.addEventListener("click", function(e) {
	        if (!is_toggle) {
	          // Hide all content areas first
	          for (let a = 0; a < all_contents.length; a++) {
	            _this.closeAccordion(all_toggles[a], all_contents[a]);
	          }

	          // Expand the clicked item
	          _this.openAccordion(toggle, content);
	        } else {
	          // Toggle the clicked item
	          if (toggle.classList.contains("is-open")) {
	            _this.closeAccordion(toggle, content);
	          } else {
	            _this.openAccordion(toggle, content);
	          }
	        }
	      });

	      // Expand the first item
	      if (i === 0 && is_first_expanded) {
	        _this.openAccordion(toggle, content);
	      }
	    }
	  }
	};

	(function() {
	  // Initiate all instances on the page
	  const accordions = document.getElementsByClassName("accordions");
	  for (let i = 0; i < accordions.length; i++) {
	    Accordion.init(accordions[i]);
	  }
	})();


	if ($.fn.owlCarousel && $('.owl-service-item').length) {
	  $('.owl-service-item').owlCarousel({
		items:3,
		loop:true,
		dots: true,
		nav: true,
		autoplay: true,
		margin:30,
		  responsive:{
			  0:{
				  items:1
			  },
			  600:{
				  items:2
			  },
			  1000:{
				  items:3
			  }
		  }
	  });
	}

	if ($.fn.owlCarousel && $('.owl-courses-item').length) {
	  $('.owl-courses-item').owlCarousel({
		items:4,
		loop:true,
		dots: true,
		nav: true,
		autoplay: true,
		margin:30,
		  responsive:{
			  0:{
				  items:1
			  },
			  600:{
				  items:2
			  },
			  1000:{
				  items:4
			  }
		  }
	  });
	}
	

	// Menu Dropdown Toggle
	if($('.menu-trigger').length){
		$(".menu-trigger").on('click', function() {	
			$(this).toggleClass('active');
			$('.header-area .nav').slideToggle(200);
		});
	}


	// Menu elevator animation
	$('.scroll-to-section a[href*=\\#]:not([href=\\#])').on('click', function() {
		if (location.pathname.replace(/^\//,'') == this.pathname.replace(/^\//,'') && location.hostname == this.hostname) {
			var target = $(this.hash);
			target = target.length ? target : $('[name=' + this.hash.slice(1) +']');
			if (target.length) {
				var width = $(window).width();
				if(width < 991) {
					$('.menu-trigger').removeClass('active');
					$('.header-area .nav').slideUp(200);	
				}				
				$('html,body').animate({
					scrollTop: (target.offset().top) - 80
				}, 700);
				return false;
			}
		}
	});

	var scrollSpyTicking = false;
	var scrollSpyActive = true;

	function onScroll(){
	    if (!scrollSpyActive || scrollSpyTicking) return;
	    scrollSpyTicking = true;
	    window.requestAnimationFrame(function() {
	        var scrollPos = window.pageYOffset || document.documentElement.scrollTop || 0;
	        $('.nav a').each(function () {
	            var currLink = $(this);
	            var href = String(currLink.attr('href') || '');
	            if (href.charAt(0) !== '#' || href.length < 2) return;
	            var refElement = $(href);
	            if (!refElement.length) return;
	            var pos = refElement.position();
	            if (!pos) return;
	            if (pos.top <= scrollPos && pos.top + refElement.height() > scrollPos) {
	                $('.nav ul li a').removeClass('active');
	                currLink.addClass('active');
	            } else {
	                currLink.removeClass('active');
	            }
	        });
	        scrollSpyTicking = false;
	    });
	}

	$(document).ready(function () {
	    window.addEventListener('scroll', onScroll, { passive: true });
	    
	    //smoothscroll
	    $('.scroll-to-section a[href^="#"]').on('click', function (e) {
	        e.preventDefault();
	        scrollSpyActive = false;
	        
	        $('.scroll-to-section a').each(function () {
	            $(this).removeClass('active');
	        });
	        $(this).addClass('active');
	      
	        var target = this.hash;
	        var $target = $(this.hash);
	        if (!$target.length || !$target.offset()) {
	            scrollSpyActive = true;
	            return;
	        }
	        $('html, body').stop().animate({
	            scrollTop: ($target.offset().top) - 79
	        }, 500, 'swing', function () {
	            window.location.hash = target;
	            scrollSpyActive = true;
	        });
	    });
	});

	// Page loading animation
	$(window).on('load', function() {
		if ($grid && $grid.length) {
			$grid.isotope('layout');
		}
		if($('.cover').length && $.fn.parallax){
			$('.cover').parallax({
				imageSrc: $('.cover').data('image'),
				zIndex: '1'
			});
		}

		if ($('#preloader').length) {
			$('#preloader').animate({
				'opacity': '0'
			}, 600, function(){
				setTimeout(function(){
					$('#preloader').css('visibility', 'hidden').fadeOut();
				}, 300);
			});
		}
	});

	

	const dropdownOpener = $('.main-nav ul.nav .has-sub > a');

    // Open/Close Submenus
    if (dropdownOpener.length) {
        dropdownOpener.each(function () {
            var _this = $(this);

            _this.on('tap click', function (e) {
                var thisItemParent = _this.parent('li'),
                    thisItemParentSiblingsWithDrop = thisItemParent.siblings('.has-sub');

                if (thisItemParent.hasClass('has-sub')) {
                    var submenu = thisItemParent.find('> ul.sub-menu');

                    if (submenu.is(':visible')) {
                        submenu.slideUp(450, 'easeInOutQuad');
                        thisItemParent.removeClass('is-open-sub');
                    } else {
                        thisItemParent.addClass('is-open-sub');

                        if (thisItemParentSiblingsWithDrop.length === 0) {
                            thisItemParent.find('.sub-menu').slideUp(400, 'easeInOutQuad', function () {
                                submenu.slideDown(250, 'easeInOutQuad');
                            });
                        } else {
                            thisItemParent.siblings().removeClass('is-open-sub').find('.sub-menu').slideUp(250, 'easeInOutQuad', function () {
                                submenu.slideDown(250, 'easeInOutQuad');
                            });
                        }
                    }
                }

                e.preventDefault();
            });
        });
    }


	function visible(partial) {
        var $t = partial;
        if (!$t || !$t.length) return false;
        var offset = $t.offset();
        if (!offset) return false;

        var $w = jQuery(window),
            viewTop = $w.scrollTop(),
            viewBottom = viewTop + $w.height(),
            _top = offset.top,
            _bottom = _top + $t.height(),
            compareTop = partial === true ? _bottom : _top,
            compareBottom = partial === true ? _top : _bottom;

        return ((compareBottom <= viewBottom) && (compareTop >= viewTop) && $t.is(':visible'));

    }

    var counterTicking = false;
    window.addEventListener('scroll', function() {
        var $digits = $('.count-digit');
        if (!$digits.length || $digits.hasClass('counter-loaded') || counterTicking) return;
        counterTicking = true;
        window.requestAnimationFrame(function() {
            if (visible($digits.first()) && !$digits.hasClass('counter-loaded')) {
                $digits.addClass('counter-loaded');
                $digits.each(function() {
                    var $this = $(this);
                    jQuery({ Counter: 0 }).animate({
                        Counter: $this.text()
                    }, {
                        duration: 3000,
                        easing: 'swing',
                        step: function() {
                            $this.text(Math.ceil(this.Counter));
                        }
                    });
                });
            }
            counterTicking = false;
        });
    }, { passive: true });


})(window.jQuery);