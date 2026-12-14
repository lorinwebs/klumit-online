'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useCartStore } from '@/store/cartStore';
import { ChevronLeft, ChevronRight, ChevronDown, X, Share2, Maximize2 } from 'lucide-react';
import Link from 'next/link';
import Toast from '@/components/Toast';
import ProductCard from '@/components/ProductCard';
import Tooltip from '@/components/Tooltip';
import ImageZoomModal from '@/components/ImageZoomModal';
import { trackProductViewed, trackAddToCart } from '@/lib/analytics';
import { useLanguage } from '@/lib/LanguageContext';
import { useTranslateHTML } from '@/lib/hooks/useTranslateHTML';
import SoldOutBadge from '@/components/SoldOutBadge';
import { getVariantStockState, isProductSoldOut } from '@/lib/product-availability';
import { formatShekels as formatPrice } from '@/lib/format-price';
import { discountedPrice, promotionForVendor } from '@/lib/site-promotion';
import { resolveModelSku } from '@/lib/product-sku';

/** Scheduled sale price for this vendor, or null when that product is not on sale. */
function salePrice(amount: string, vendor?: string | null): string | null {
  const promotion = promotionForVendor(vendor);
  return promotion ? formatPrice(discountedPrice(parseFloat(amount), promotion.percent)) : null;
}
import {
  detectProductMaterial,
  materialTranslationKey,
} from '@/lib/product-material';
import { parseProductDimensions } from '@/lib/product-dimensions';
import { whatsappUrl } from '@/lib/contact';
import WhatsAppIcon from '@/components/WhatsAppIcon';

interface Product {
  id: string;
  title: string;
  handle: string;
  description: string;
  descriptionHtml?: string;
  productType?: string;
  vendor?: string;
  tags?: string[];
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  images: {
    edges: Array<{
      node: {
        url: string;
        altText: string | null;
      };
    }>;
  };
  variants: {
    edges: Array<{
      node: {
        id: string;
        sku?: string | null;
        title: string;
        price: {
          amount: string;
          currencyCode: string;
        };
        availableForSale: boolean;
        quantityAvailable: number;
        selectedOptions?: Array<{
          name: string;
          value: string;
        }>;
        image?: {
          url: string;
          altText: string | null;
        } | null;
      };
    }>;
  };
}

interface ProductClientProps {
  product: Product;
  relatedProducts: Product[];
}

function RelatedProductCard({ relatedProduct, formatPrice }: { relatedProduct: Product; formatPrice: (p: string) => string }) {
  const [imgIndex, setImgIndex] = useState(0);
  const images = relatedProduct.images.edges;
  const hasMultipleImages = images.length > 1;
  const soldOut = isProductSoldOut(relatedProduct);

  return (
    <div className="related-card flex-shrink-0 snap-start w-[calc(50%-8px)] md:w-[calc(25%-12px)]">
      <div className="relative aspect-[3/4] overflow-hidden bg-cream-warm border border-sand/60 group">
        <div className="absolute inset-0 flex items-center justify-center z-0">
          <div className="w-5 h-5 border-2 border-sand-dark border-t-espresso rounded-full animate-spin" />
        </div>
        <Link href={`/products/${relatedProduct.handle}`} className="block w-full h-full relative z-[1]">
          {images[imgIndex]?.node.url && (
            <Image
              src={images[imgIndex].node.url}
              alt={relatedProduct.title}
              fill
              className="object-cover transition-opacity duration-300"
              sizes="(max-width: 768px) 45vw, 23vw"
            />
          )}
        </Link>
        {hasMultipleImages && (
          <>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
              }}
              className="absolute left-1 top-1/2 -translate-y-1/2 bg-cream/90 hover:bg-cream shadow-sm rounded-full w-7 h-7 flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 z-10"
              aria-label="Previous image"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 bg-cream/90 hover:bg-cream shadow-sm rounded-full w-7 h-7 flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 z-10"
              aria-label="Next image"
            >
              <ChevronRight size={16} />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
              {images.slice(0, 5).map((_, i) => (
                <span
                  key={i}
                  className={`block w-1.5 h-1.5 rounded-full transition-colors duration-300 ${i === imgIndex ? 'bg-espresso' : 'bg-sand-dark'}`}
                />
              ))}
            </div>
          </>
        )}
        {soldOut && <SoldOutBadge />}
      </div>
      <Link href={`/products/${relatedProduct.handle}`} className="block mt-3 text-center space-y-1">
        <h3 className="text-xs md:text-sm font-light tracking-tight text-espresso line-clamp-2">
          {relatedProduct.title}
        </h3>
        {(() => {
          const amount = relatedProduct.priceRange.minVariantPrice.amount;
          const sale = salePrice(amount, relatedProduct.vendor);
          return sale ? (
            <p className="text-xs md:text-sm font-normal">
              <span className="font-semibold text-sale">₪{sale}</span>{' '}
              <span className="text-stone line-through">₪{formatPrice(amount)}</span>
            </p>
          ) : (
            <p className="text-xs md:text-sm font-normal text-stone">₪{formatPrice(amount)}</p>
          );
        })()}
      </Link>
    </div>
  );
}

export default function ProductClient({ product, relatedProducts: initialRelatedProducts }: ProductClientProps) {
  const { t, language } = useLanguage();
  const [selectedVariant, setSelectedVariant] = useState<string>(() => {
    if (product.variants.edges.length > 0) return product.variants.edges[0].node.id;
    return '';
  });
  const [selectedImage, setSelectedImage] = useState<string>(() => {
    if (product.variants.edges.length > 0 && product.variants.edges[0].node.image?.url) {
      return product.variants.edges[0].node.image.url;
    }
    if (product.images.edges.length > 0) return product.images.edges[0].node.url;
    return '';
  });
  const [currentImageIndex, setCurrentImageIndex] = useState(() => {
    if (product.variants.edges.length > 0 && product.variants.edges[0].node.image?.url) {
      const idx = product.images.edges.findIndex(({ node }) => node.url === product.variants.edges[0].node.image?.url);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [showToast, setShowToast] = useState(false);
  const [showStockToast, setShowStockToast] = useState(false);
  const [stockMessage, setStockMessage] = useState('');
  const [showFloatingCart, setShowFloatingCart] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [relatedProducts] = useState<Product[]>(initialRelatedProducts);
  const availableRelatedProducts = relatedProducts.filter((p) => !isProductSoldOut(p));
  const [showZoomModal, setShowZoomModal] = useState(false);
  const [zoomImageIndex, setZoomImageIndex] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterError, setNewsletterError] = useState('');
  const addItem = useCartStore((state) => state.addItem);
  const items = useCartStore((state) => state.items);
  const imageRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  /** Desktop gallery stack (document flow — page scroll, not inner overflow) */
  const galleryDesktopRootRef = useRef<HTMLDivElement | null>(null);
  const relatedScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  const intersectionObserverRef = useRef<IntersectionObserver | null>(null);
  const [galleryScrollAtEnd, setGalleryScrollAtEnd] = useState(false);
  const [galleryHasOverflow, setGalleryHasOverflow] = useState(false);
  
  // Translate product description
  const { translatedContent: translatedDescription } = useTranslateHTML(
    product.descriptionHtml || product.description,
    language
  );

  const whatsappContactHref = useMemo(() => {
    const msg =
      language === 'he'
        ? `היי, יש לי שאלה לגבי: ${product.title}`
        : language === 'ru'
          ? `Здравствуйте, вопрос по товару: ${product.title}`
          : `Hi — a question about: ${product.title}`;
    return whatsappUrl(msg);
  }, [language, product.title]);

  // Type for variant node
  type VariantNode = Product['variants']['edges'][0]['node'];

  // Extract colors from variants
  const getColorFromVariant = useCallback((variant: VariantNode): string | null => {
    const colorOption = variant.selectedOptions?.find(opt => 
      opt.name.toLowerCase() === 'color' || 
      opt.name.toLowerCase() === 'צבע' ||
      opt.name.toLowerCase() === 'colour'
    );
    return colorOption?.value || null;
  }, []);

  // Convert color name to hex value
  const getColorHex = (colorName: string): string => {
    const colorMap: { [key: string]: string } = {
      // English colors
      'black': '#000000',
      'white': '#FFFFFF',
      'red': '#FF0000',
      'blue': '#0000FF',
      'green': '#008000',
      'yellow': '#FFFF00',
      'orange': '#FFA500',
      'purple': '#800080',
      'pink': '#FFC0CB',
      'brown': '#A52A2A',
      'gray': '#808080',
      'grey': '#808080',
      'navy': '#000080',
      'beige': '#F5F5DC',
      'khaki': '#C3B091',
      'taupe': '#6B5A58',
      'tan': '#D2B48C',
      'camel': '#C19A6B',
      'camal': '#C19A6B',
      'burgundy': '#800020',
      'maroon': '#800000',
      'coral': '#FF7F50',
      'turquoise': '#40E0D0',
      'teal': '#008080',
      'olive': '#808000',
      'lime': '#00FF00',
      'cyan': '#00FFFF',
      'magenta': '#FF00FF',
      'gold': '#FFD700',
      'silver': '#C0C0C0',
      // Hebrew colors
      'שחור': '#000000',
      'לבן': '#FFFFFF',
      'אדום': '#FF0000',
      'כחול': '#0000FF',
      'ירוק': '#008000',
      'צהוב': '#FFFF00',
      'כתום': '#FFA500',
      'סגול': '#800080',
      'ורוד': '#FFC0CB',
      'חום': '#A52A2A',
      'אפור': '#808080',
      'כחול כהה': '#000080',
      'בז': '#F5F5DC',
      'קרם': '#FFFDD0',
      'בורדו': '#800020',
      'טורקיז': '#40E0D0',
      'זהב': '#FFD700',
      'כסף': '#C0C0C0',
    };
    
    const normalizedName = colorName.toLowerCase().trim();
    return colorMap[normalizedName] || '#CCCCCC'; // Default gray if color not found
  };

  // Group variants by color
  const colorMap = new Map<string, VariantNode[]>();
  product.variants.edges.forEach(({ node }) => {
    const color = getColorFromVariant(node);
    if (color) {
      if (!colorMap.has(color)) {
        colorMap.set(color, []);
      }
      colorMap.get(color)!.push(node);
    }
  });

  // Get available colors
  const availableColors = Array.from(colorMap.keys());
  const hasColors = availableColors.length > 0;

  // Get current variant's color
  const currentVariant = useMemo(() => 
    product.variants.edges.find((e) => e.node.id === selectedVariant)?.node,
    [product.variants.edges, selectedVariant]
  );
  
  const currentColor = useMemo(() => 
    currentVariant ? getColorFromVariant(currentVariant) : null,
    [currentVariant, getColorFromVariant]
  );

  // Filter images by selected variant/color
  const filteredImages = useMemo(() => {
    if (!hasColors || !currentColor) {
      return product.images.edges;
    }

    // If variant has its own image, prioritize it
    if (currentVariant?.image?.url) {
      const variantImage = currentVariant.image.url;
      // Check if variant image is in product images
      const variantImageInList = product.images.edges.find(
        ({ node }) => node.url === variantImage
      );
      
      if (variantImageInList) {
        // Return images starting with variant image
        const variantIndex = product.images.edges.findIndex(
          ({ node }) => node.url === variantImage
        );
        return [
          ...product.images.edges.slice(variantIndex),
          ...product.images.edges.slice(0, variantIndex)
        ];
      }
      
      // If variant image is not in product images, add it first
      return [
        { node: { url: variantImage, altText: currentVariant.image.altText } },
        ...product.images.edges
      ];
    }

    // Fallback: return all images
    return product.images.edges;
  }, [hasColors, currentColor, currentVariant, product.images.edges]);

  const updateGalleryScrollHint = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(min-width: 768px)').matches) {
      setGalleryScrollAtEnd(true);
      setGalleryHasOverflow(false);
      return;
    }
    const root = galleryDesktopRootRef.current;
    if (!root) return;
    const vh = window.innerHeight;
    const rect = root.getBoundingClientRect();
    const galleryTallerThanViewport = rect.height > vh + 4;
    const bottomVisibleOrPast = rect.bottom <= vh + 32;
    setGalleryScrollAtEnd(!galleryTallerThanViewport || bottomVisibleOrPast);
    setGalleryHasOverflow(
      filteredImages.length > 1 && galleryTallerThanViewport && rect.bottom > vh + 16
    );
  }, [filteredImages.length]);

  useEffect(() => {
    updateGalleryScrollHint();
    const root = galleryDesktopRootRef.current;
    const ro = new ResizeObserver(() => updateGalleryScrollHint());
    if (root) ro.observe(root);
    window.addEventListener('scroll', updateGalleryScrollHint, { passive: true });
    window.addEventListener('resize', updateGalleryScrollHint);
    const t = window.setTimeout(updateGalleryScrollHint, 350);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', updateGalleryScrollHint);
      window.removeEventListener('resize', updateGalleryScrollHint);
      window.clearTimeout(t);
    };
  }, [filteredImages, updateGalleryScrollHint]);

  // Track product view
  useEffect(() => {
    // Small delay to ensure Meta Pixel is initialized
    const timer = setTimeout(() => {
      trackProductViewed({
        id: product.id,
        name: product.title,
        price: parseFloat(product.priceRange.minVariantPrice.amount),
        currency: product.priceRange.minVariantPrice.currencyCode,
      });
    }, 100);
    
    return () => clearTimeout(timer);
  }, [product.id, product.title, product.priceRange.minVariantPrice]);

  // Update image when variant changes
  useEffect(() => {
    if (currentVariant?.image?.url) {
      const variantImageUrl = currentVariant.image.url;
      const imageIndex = filteredImages.findIndex(
        ({ node }) => node.url === variantImageUrl
      );
      if (imageIndex >= 0) {
        setSelectedImage(variantImageUrl);
        setCurrentImageIndex(imageIndex);
      }
    }
  }, [selectedVariant, currentVariant, filteredImages]);

  // Use Intersection Observer instead of scroll listener for better performance
  useEffect(() => {
    if (!product) return;

    if (intersectionObserverRef.current) {
      intersectionObserverRef.current.disconnect();
    }

    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        let mostVisibleEntry: IntersectionObserverEntry | null = null;
        let maxRatio = 0;

        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio;
            mostVisibleEntry = entry;
          }
        }

        if (mostVisibleEntry) {
          const target = mostVisibleEntry.target as HTMLElement;
          if (target?.dataset) {
            const imageUrl = target.dataset.imageUrl;
            if (imageUrl && imageUrl !== selectedImage) {
              setSelectedImage(imageUrl);
            }
          }
        }
      },
      {
        root: null,
        threshold: [0, 0.25, 0.5, 0.75, 1],
        rootMargin: '-18% 0px -18% 0px',
      }
    );

    const attach = () => {
      filteredImages.forEach(({ node }) => {
        const imageElement = imageRefs.current[node.url];
        if (imageElement) {
          imageElement.setAttribute('data-image-url', node.url);
          observer.observe(imageElement);
        }
      });
    };

    attach();
    const id = requestAnimationFrame(attach);
    intersectionObserverRef.current = observer;

    return () => {
      cancelAnimationFrame(id);
      intersectionObserverRef.current?.disconnect();
    };
  }, [product, selectedImage, filteredImages]);

  // Mobile buy bar only once the in-page purchase block has left the screen.
  // ResizeObserver catches the shift when webfonts and photos settle, which a single
  // scroll read misses — that was leaving the bar up over a button already in view.
  useEffect(() => {
    const update = () => {
      const ctaSection = document.querySelector('[data-cta-section]');
      if (!ctaSection) return;
      const rect = ctaSection.getBoundingClientRect();
      const onScreen = rect.bottom > 8 && rect.top < window.innerHeight - 8;
      setShowFloatingCart(!onScreen);
    };

    let cancelled = false;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    document.fonts?.ready.then(() => {
      if (!cancelled) update();
    });
    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // Handle swipe for mobile images
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current || !product) return;
    
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50;

    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0) {
        // Swipe left - next image
        const newIndex = currentImageIndex === filteredImages.length - 1 
          ? 0 
          : currentImageIndex + 1;
        setCurrentImageIndex(newIndex);
        setSelectedImage(filteredImages[newIndex].node.url);
      } else {
        // Swipe right - previous image
        const newIndex = currentImageIndex === 0 
          ? filteredImages.length - 1 
          : currentImageIndex - 1;
        setCurrentImageIndex(newIndex);
        setSelectedImage(filteredImages[newIndex].node.url);
      }
    }

    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  const handleAddToCart = async () => {
    if (!product || !selectedVariant || isAddingToCart || !currentVariant) return;

    const existingItem = items.find((i) => i.variantId === currentVariant.id);
    const currentQuantity = existingItem?.quantity || 0;
    const stockState = getVariantStockState({
      availableForSale: currentVariant.availableForSale,
      quantityAvailable: currentVariant.quantityAvailable,
      cartQuantity: currentQuantity,
    });

    if (stockState === 'in_cart') {
      setStockMessage(t('products.inYourCart'));
      setShowStockToast(true);
      setTimeout(() => setShowStockToast(false), 3000);
      return;
    }

    if (stockState === 'sold_out') {
      setStockMessage(t('products.outOfStock'));
      setShowStockToast(true);
      setTimeout(() => setShowStockToast(false), 3000);
      return;
    }

    const quantityAvailable = currentVariant.quantityAvailable;
    if (
      quantityAvailable !== undefined &&
      quantityAvailable !== null &&
      currentQuantity + 1 > quantityAvailable
    ) {
      setStockMessage(`${t('products.stockWarning')} ${quantityAvailable} ${t('products.stockLeft')}`);
      setShowStockToast(true);
      setTimeout(() => setShowStockToast(false), 3000);
      return;
    }

    // Set loading state
    setIsAddingToCart(true);

    // Use variant image if available, otherwise use selected image
    const imageToUse = currentVariant.image?.url || selectedImage;

    await addItem({
      id: currentVariant.id,
      variantId: currentVariant.id,
      title: product.title,
      price: currentVariant.price.amount,
      vendor: product.vendor,
      currencyCode: currentVariant.price.currencyCode,
      image: imageToUse,
      available: currentVariant.availableForSale,
      quantityAvailable: currentVariant.quantityAvailable,
      color: currentColor || undefined,
      variantTitle: currentVariant.title,
      handle: product.handle,
    });

    // Track add to cart
    trackAddToCart({
      id: currentVariant.id,
      name: product.title,
      price: parseFloat(currentVariant.price.amount),
      currency: currentVariant.price.currencyCode,
      variant: currentVariant.title,
      quantity: 1,
    });

    // Show toast
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 2000);

    // Keep button disabled for 500ms to prevent double clicks
    setTimeout(() => {
      setIsAddingToCart(false);
    }, 500);
  };

  // Handle color selection
  const handleColorSelect = (color: string) => {
    const variantsForColor = colorMap.get(color);
    if (variantsForColor && variantsForColor.length > 0) {
      // Select first available variant for this color, or first variant if none available
      const availableVariant = variantsForColor.find(v => v.availableForSale) || variantsForColor[0];
      setSelectedVariant(availableVariant.id);
    }
  };

  const isRtl = language === 'he';

  // Mobile carousel: show the image at this position, wrapping around at either end
  const showMobileImage = (index: number) => {
    const count = filteredImages.length;
    const wrapped = (index + count) % count;
    setCurrentImageIndex(wrapped);
    setSelectedImage(filteredImages[wrapped].node.url);
  };

  // Handle image click to open zoom modal
  const handleImageClick = (index: number) => {
    setZoomImageIndex(index);
    setShowZoomModal(true);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterConsent) return;
    
    setNewsletterStatus('loading');
    setNewsletterError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      if (res.ok) {
        setNewsletterStatus('success');
        setNewsletterEmail('');
        setNewsletterConsent(false);
      } else {
        setNewsletterStatus('error');
        setNewsletterError('אירעה שגיאה, נסו שוב');
      }
    } catch {
      setNewsletterStatus('error');
      setNewsletterError('אירעה שגיאה, נסו שוב');
    }
  };

  // Share to WhatsApp
  const handleShareWhatsApp = async () => {
    const productUrl = typeof window !== 'undefined' 
      ? window.location.href 
      : `https://www.klumit-online.co.il/products/${product.handle}`;
    const text = `${product.title} - ₪${promoPrice ?? price}\n${productUrl}`;
    
    // Send notification to Telegram
    try {
      await fetch('/api/telegram/notify-whatsapp-share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productTitle: product.title,
          productUrl: productUrl,
          productPrice: `₪${promoPrice ?? price}`,
        }),
      });
    } catch (error) {
      // Silent fail - don't break WhatsApp share if Telegram fails
      console.warn('Failed to send WhatsApp share notification:', error);
    }
    
    if (typeof window !== 'undefined') {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      
      // Try Web Share API first on mobile (opens WhatsApp directly with text)
      if (isMobile && navigator.share) {
        try {
          await navigator.share({
            title: product.title,
            text: text,
            url: productUrl,
          });
          return; // Success - Web Share API handled it
        } catch (error: any) {
          // User cancelled or share failed, fall through to WhatsApp URL
          if (error.name === 'AbortError') {
            return; // User cancelled, don't proceed
          }
        }
      }
      
      // Fallback: Use WhatsApp URL scheme
      // For iOS: whatsapp://send?text=...
      // For Android: https://wa.me/?text=... (works better than intent://)
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      const isAndroid = /Android/i.test(navigator.userAgent);
      
      let whatsappUrl: string;
      if (isIOS) {
        // iOS: Use whatsapp:// protocol to open app directly
        whatsappUrl = `whatsapp://send?text=${encodeURIComponent(text)}`;
      } else if (isAndroid) {
        // Android: Use intent:// to open app directly, fallback to wa.me
        whatsappUrl = `intent://send?text=${encodeURIComponent(text)}#Intent;scheme=whatsapp;package=com.whatsapp;end`;
      } else {
        // Desktop: Use wa.me
        whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      }
      
      // Try to open WhatsApp app directly
      if (isMobile) {
        window.location.href = whatsappUrl;
        // Fallback after 2 seconds if app didn't open
        setTimeout(() => {
          // If still on page, open wa.me as fallback
          if (document.visibilityState === 'visible') {
            window.location.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
          }
        }, 2000);
      } else {
        // Desktop: try window.open, fallback to location.href
        const newWindow = window.open(whatsappUrl, '_blank');
        if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
          window.location.href = whatsappUrl;
        }
      }
    }
  };

  // פורמט מחיר פרימיום
  const priceAmount = currentVariant?.price.amount ?? product.priceRange.minVariantPrice.amount;
  const price = formatPrice(priceAmount);
  const modelSku = resolveModelSku(
    product.variants.edges.map(({ node }) => node),
    currentVariant
  );
  const activePromotion = promotionForVendor(product.vendor);
  const promoPrice = salePrice(priceAmount, product.vendor);
  const savingsAmount = promoPrice && activePromotion
    ? Math.max(0, Math.round(parseFloat(priceAmount) - discountedPrice(parseFloat(priceAmount), activePromotion.percent)))
    : 0;
  const material = detectProductMaterial(
    product.title,
    product.description,
    product.descriptionHtml,
    product.productType,
    product.vendor,
    ...(product.tags || [])
  );
  const materialKey = materialTranslationKey(material);

  // חילוץ השורה הראשונה מהתיאור (רק טקסט, ללא HTML)
  const extractFirstLine = (description: string | undefined): string => {
    if (!description) return '';
    
    // הסרת תגי HTML וניקוי רווחים
    const textOnly = description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    
    // נקח את המשפט הראשון (עד נקודה או שורה חדשה)
    const firstSentence = textOnly.split(/[.\n]/)[0].trim();
    return firstSentence || textOnly.split('\n')[0].trim();
  };

  // הסרת השורה הראשונה מהתיאור המלא (HTML)
  const getDescriptionWithoutFirstLine = (description: string | undefined): string => {
    if (!description) return '';
    
    const firstLine = extractFirstLine(description);
    if (!firstLine) return description;
    
    // נסיר את השורה הראשונה מהתיאור HTML
    // נחפש את הטקסט הראשון בתיאור ונסיר אותו יחד עם התגים סביבו
    const firstLineEscaped = firstLine.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // נסיר את השורה הראשונה - נחפש תבנית של טקסט + נקודה/שורה חדשה
    // נסיר גם תגי HTML שעשויים להיות סביב הטקסט
    let cleaned = description;
    
    // נסיר את השורה הראשונה אם היא מופיעה בתחילת התיאור
    const regex = new RegExp(`^\\s*(<[^>]*>\\s*)*${firstLineEscaped}[.\\s]*(</[^>]*>\\s*)*`, 'i');
    cleaned = cleaned.replace(regex, '').trim();
    
    // אם לא מצאנו, ננסה לחפש את הטקסט בכל מקום ולהסיר אותו
    if (cleaned === description) {
      // נסיר את הטקסט הראשון אם הוא מופיע בתוך תג p או div
      const pRegex = new RegExp(`(<p[^>]*>\\s*)${firstLineEscaped}[.\\s]*(</p>)`, 'i');
      cleaned = cleaned.replace(pRegex, '').trim();
      
      // אם עדיין לא מצאנו, נסיר את הטקסט הראשון פשוט
      if (cleaned === description) {
        const simpleRegex = new RegExp(`${firstLineEscaped}[.\\s]*`, 'i');
        cleaned = cleaned.replace(simpleRegex, '').trim();
      }
    }
    
    return cleaned || description;
  };

  // Use translated description — strip accidental Shopify paste artifacts
  const descriptionToUse = (translatedDescription || product.descriptionHtml || product.description || '')
    .replace(/<meta\s+charset=["']?utf-8["']?\s*\/?>/gi, '');
  const firstLine = extractFirstLine(descriptionToUse);
  const descriptionWithoutFirstLine = getDescriptionWithoutFirstLine(descriptionToUse);

  // Render CTA buttons component (reusable)
  const renderCTAs = (isMobile: boolean = false) => {
    const existingItem = items.find((i) => i.variantId === currentVariant?.id);
    const currentQuantity = existingItem?.quantity || 0;
    const stockState = getVariantStockState({
      availableForSale: currentVariant?.availableForSale,
      quantityAvailable: currentVariant?.quantityAvailable,
      cartQuantity: currentQuantity,
    });
    const isInCart = stockState === 'in_cart';
    const isSoldOut = stockState === 'sold_out';
    const tooltipText = isInCart
      ? t('products.inYourCart')
      : isSoldOut
        ? t('products.outOfStock')
        : undefined;
    const isDisabled = isSoldOut || isInCart || isAddingToCart;
    const buttonLabel = isAddingToCart
      ? t('products.addingToCart')
      : isInCart
        ? t('products.inYourCart')
        : isSoldOut
          ? t('products.outOfStock')
          : t('products.addToCart');
    const button = (
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={isDisabled}
        className={`w-full text-white ${isMobile ? 'py-3 px-6' : 'py-4 px-6'} text-sm tracking-luxury uppercase font-light transition-luxury flex items-center justify-center gap-2 ${
          isAddingToCart
            ? 'bg-emerald-600 cursor-wait'
            : isDisabled
              ? 'bg-sand text-stone cursor-not-allowed'
              : 'bg-espresso hover:bg-espresso-light'
        } disabled:bg-sand disabled:text-stone disabled:cursor-not-allowed disabled:hover:bg-sand`}
      >
        {isAddingToCart ? (
          <>
            <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            {t('products.addedToCart')}
          </>
        ) : (
          buttonLabel
        )}
      </button>
    );
    const addToCartButton = tooltipText ? (
      <Tooltip content={tooltipText} position="top" disabled={isAddingToCart}>
        {button}
      </Tooltip>
    ) : button;

    return (
      <div className="space-y-2.5">
        {addToCartButton}
        <a
          href={whatsappContactHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 border border-sand-dark px-4 py-3 text-[13px] font-light tracking-wide text-espresso transition-colors duration-300 hover:border-espresso"
        >
          <WhatsAppIcon className="h-[18px] w-[18px] shrink-0 text-[#128C7E]" />
          {t('products.whatsappContactCta')}
        </a>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="!min-h-0 !min-w-0 mx-auto flex items-center justify-center gap-1.5 py-1 text-xs font-light text-stone underline-offset-4 transition-colors hover:text-espresso hover:underline"
        >
          <Share2 size={14} strokeWidth={1.5} aria-hidden />
          {t('products.shareViaWhatsApp')}
        </button>
      </div>
    );
  };

  return (
    <>

      <main
        id="main-content"
        className={`mx-auto w-full max-w-[1400px] flex-grow px-4 pt-0 md:py-20 ${showFloatingCart ? 'pb-28 md:pb-20' : 'pb-16 md:pb-20'}`}
        role="main"
      >
        <div className="grid grid-cols-12 gap-4 md:gap-6 items-start md:items-stretch">
          {/* Left Side - Thumbnail Images (Desktop only) */}
          <div className="hidden md:block col-span-1 order-3 md:self-stretch">
            {filteredImages.length > 0 && (
              <div className="flex flex-col gap-2 md:sticky md:top-32">
                {filteredImages.map(({ node }, index) => (
                  <button
                    key={node.url}
                    onClick={() => {
                      setSelectedImage(node.url);
                      setCurrentImageIndex(index);
                      const imageElement = imageRefs.current[node.url];
                      if (imageElement) {
                        imageElement.scrollIntoView({
                          behavior: 'smooth',
                          block: 'center',
                        });
                      }
                    }}
                    className={`relative w-full aspect-[3/4] overflow-hidden border transition-luxury ${
                      selectedImage === node.url
                        ? 'border-espresso ring-2 ring-espresso ring-opacity-20 opacity-100'
                        : 'border-sand hover:border-stone opacity-50 hover:opacity-80'
                    }`}
                  >
                    <Image
                      src={node.url}
                      alt={node.altText || product.title}
                      fill
                      className="object-cover"
                      sizes="8vw"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Center — document scroll on desktop (tall gallery); sticky product column on the right */}
          <div className="col-span-12 md:col-span-7 order-1 md:order-2 flex flex-col">
            <div className="flex flex-col">
              {/* Mobile - Swipeable Image Carousel */}
              <div className="md:hidden mb-1">
                <div
                  className="relative overflow-hidden"
                  onTouchStart={(e) => {
                    // Start both from the same point, so a tap (on an arrow or a dot) is not read
                    // as a swipe measured against where the previous swipe ended
                    touchStartX.current = e.touches[0].clientX;
                    touchEndX.current = e.touches[0].clientX;
                  }}
                  onTouchMove={(e) => { touchEndX.current = e.touches[0].clientX; }}
                  onTouchEnd={() => {
                    const diff = touchStartX.current - touchEndX.current;
                    if (Math.abs(diff) > 50) {
                      if (diff > 0 && currentImageIndex < filteredImages.length - 1) {
                        setCurrentImageIndex(prev => prev + 1);
                        setSelectedImage(filteredImages[currentImageIndex + 1]?.node.url);
                      } else if (diff < 0 && currentImageIndex > 0) {
                        setCurrentImageIndex(prev => prev - 1);
                        setSelectedImage(filteredImages[currentImageIndex - 1]?.node.url);
                      }
                    }
                  }}
                >
                  <div
                    className="flex transition-transform duration-300 ease-out"
                    style={{ transform: `translateX(${(isRtl ? 1 : -1) * currentImageIndex * 100}%)` }}
                  >
                    {filteredImages.map(({ node }, index) => (
                      <div
                        key={node.url}
                        className="relative bg-cream w-full flex-shrink-0 cursor-pointer border border-sand/50 flex items-center justify-center px-2 py-2"
                        onClick={() => handleImageClick(index)}
                      >
                        <Image
                          src={node.url}
                          alt={`${product.title} - תמונה ${index + 1}`}
                          width={2000}
                          height={2500}
                          className="studio-photo h-auto w-full max-h-[min(24vh,220px)] object-contain object-center"
                          priority={index === 0}
                          loading={index <= 1 ? 'eager' : 'lazy'}
                          sizes="100vw"
                        />
                      </div>
                    ))}
                  </div>
                  {/* Side arrows. The next image sits on the left in Hebrew and on the right otherwise,
                      so each arrow brings in the image from its own side; past the last image it wraps. */}
                  {filteredImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => showMobileImage(currentImageIndex + (isRtl ? 1 : -1))}
                        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center text-espresso"
                        aria-label={t(isRtl ? 'products.nextImage' : 'products.previousImage')}
                      >
                        <ChevronLeft size={28} strokeWidth={1.25} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => showMobileImage(currentImageIndex + (isRtl ? -1 : 1))}
                        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center text-espresso"
                        aria-label={t(isRtl ? 'products.previousImage' : 'products.nextImage')}
                      >
                        <ChevronRight size={28} strokeWidth={1.25} aria-hidden />
                      </button>
                    </>
                  )}
                  {/* Dot indicators — the button keeps a comfortable tap area, the visible dot stays small
                      (the global 44px touch-target rule would otherwise inflate the dots themselves) */}
                  {filteredImages.length > 1 && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex z-10">
                      {filteredImages.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => { setCurrentImageIndex(i); setSelectedImage(filteredImages[i]?.node.url); }}
                          className="!min-w-0 !min-h-0 p-2 flex items-center justify-center"
                          aria-label={`תמונה ${i + 1}`}
                          aria-current={i === currentImageIndex ? 'true' : undefined}
                        >
                          <span
                            aria-hidden
                            className={`block h-2 rounded-full transition-all duration-300 ${i === currentImageIndex ? 'bg-espresso w-4' : 'bg-stone/40 w-2'}`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {filteredImages.length > 1 && (
                  <p className="px-2 pt-1 text-center text-[10px] uppercase tracking-[0.14em] text-stone">
                    {t('products.gallerySwipeHint')}
                  </p>
                )}
              </div>
              {/* Desktop — stacked images; page scroll (row height = max(gallery, text) so info can stay sticky) */}
              <div className="relative hidden md:block">
                <div ref={galleryDesktopRootRef} className="rounded-sm">
                  <div className="space-y-2" style={{ width: '100%' }}>
                    {filteredImages.map(({ node }, index) => (
                      <div
                        key={node.url}
                        ref={(el) => {
                          if (imageRefs.current[node.url] && imageRefs.current[node.url] !== el) {
                            delete imageRefs.current[node.url];
                          }
                          imageRefs.current[node.url] = el;
                        }}
                        className="relative w-full bg-cream cursor-pointer hover:opacity-95 transition-opacity group border border-sand/50 flex items-center justify-center px-2 py-4"
                        onClick={() => handleImageClick(index)}
                      >
                        <Image
                          src={node.url}
                          alt={node.altText || product.title}
                          width={2000}
                          height={2500}
                        className="studio-photo w-full h-auto max-h-[min(92vh,1100px)] md:max-h-none object-contain object-center"
                        priority={selectedImage === node.url}
                        sizes="(max-width: 768px) 100vw, 55vw"
                        />
                        <div className="absolute top-4 left-4 bg-espresso/40 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-[2] pointer-events-none">
                          <Maximize2 size={20} className="text-white" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {filteredImages.length > 1 && galleryHasOverflow && !galleryScrollAtEnd && (
                  <div
                    className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-cream from-25% via-cream/95 to-transparent flex flex-col items-center justify-end gap-1 pb-3 pt-10"
                    aria-hidden
                  >
                    <ChevronDown className="w-6 h-6 text-espresso/70 animate-bounce" strokeWidth={1.5} />
                    <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-stone text-center px-3 max-w-[14rem] leading-snug">
                      {t('products.galleryScrollHint')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side - Product Info (sticky until the gallery finishes, then scrolls out with the page) */}
          <div className="col-span-12 md:col-span-4 order-2 md:order-1 md:self-stretch">
            <div className="md:sticky md:top-32">
              {/* Product Info - shared mobile & desktop */}
              <div className="text-right space-y-3 px-4 pt-2 md:space-y-5 md:px-0 md:pt-0">
                {/* Title */}
                <div>
                  <h1 className="text-2xl md:text-4xl lg:text-5xl font-light font-display leading-tight text-espresso">
                    {product.title}
                  </h1>
                  {firstLine && (
                    <p className="text-xs md:text-sm font-light text-stone tracking-luxury mt-1 md:mt-2">
                      {firstLine}
                    </p>
                  )}
                  {materialKey ? (
                      <p
                        className={`mt-3 inline-flex items-center text-[11px] md:text-xs tracking-[0.14em] uppercase px-2.5 py-1 border ${
                          material === 'leather'
                            ? 'border-espresso/30 text-espresso bg-cream-warm'
                            : 'border-sand-dark text-stone-dark bg-sand/40'
                        }`}
                      >
                        {t(materialKey)}
                        {product.vendor ? (
                          <span className="mx-1.5 opacity-40" aria-hidden>
                            ·
                          </span>
                        ) : null}
                        {product.vendor ? (
                          <span className="normal-case tracking-normal font-light opacity-80">
                            {product.vendor}
                          </span>
                        ) : null}
                      </p>
                  ) : null}
                </div>

                {/* Price */}
                <div>
                  {promoPrice ? (
                    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-[1.75rem] font-normal leading-none text-sale md:text-3xl">₪{promoPrice}</span>
                      <span className="text-base font-light text-stone line-through md:text-lg">₪{price}</span>
                      <span className="bg-sale px-2 py-1 text-xs font-semibold leading-none text-white">
                        <span dir="ltr">-{activePromotion?.percent}%</span>
                      </span>
                    </p>
                  ) : (
                    <p className="text-[1.75rem] font-normal leading-none text-espresso md:text-3xl">
                      ₪{price}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs font-light text-stone">
                    {t('products.includingVAT')}
                    {savingsAmount > 0 ? (
                      <span className="text-sale">
                        {' '}
                        · {t('products.youSave')} ₪{formatPrice(savingsAmount)}
                      </span>
                    ) : null}
                  </p>
                  <ul className="mt-3 flex flex-wrap text-[12px] font-light leading-snug text-stone-dark">
                    {(material === 'leather'
                      ? [t('products.trustLeather'), t('products.trustShipping'), t('products.trustReturns'), t('products.trustPayment')]
                      : [t('products.trustShipping'), t('products.trustReturns'), t('products.trustPayment')]
                    ).map((item) => (
                      <li key={item} className="before:mx-1.5 before:text-sand-dark before:content-['·'] first:before:content-none">
                        {item}
                      </li>
                    ))}
                    {modelSku ? (
                      <li className="before:mx-1.5 before:text-sand-dark before:content-['·'] first:before:content-none">
                        דגם: <span dir="ltr">{modelSku}</span>
                      </li>
                    ) : null}
                  </ul>
                </div>

                {/* Color Selection */}
                {hasColors && (
                  <div>
                    <label className="block text-xs md:text-sm font-light mb-2 md:mb-3 tracking-luxury uppercase text-stone">
                      {t('products.color')}
                    </label>
                    <div className="flex flex-wrap gap-3">
                      {availableColors.map((color) => {
                        const isSelected = currentColor === color;
                        const variantsForColor = colorMap.get(color) || [];
                        const isAvailable = variantsForColor.some(v => v.availableForSale);
                        const colorHex = getColorHex(color);

                        return (
                          <button
                            key={color}
                            onClick={() => handleColorSelect(color)}
                            className={`relative w-10 h-10 md:w-12 md:h-12 rounded-full border-2 transition-luxury ${
                              isSelected
                                ? 'border-espresso ring-2 ring-espresso ring-opacity-30'
                                : isAvailable
                                ? 'border-sand-dark hover:border-espresso'
                                : 'border-sand opacity-60'
                            }`}
                            style={{ backgroundColor: colorHex }}
                            title={isAvailable ? color : `${color} - ${t('products.outOfStock')}`}
                            aria-label={isAvailable ? color : `${color} - ${t('products.outOfStock')}`}
                          >
                            {!isAvailable && (
                              <X
                                size={16}
                                className="absolute inset-0 m-auto text-espresso stroke-[3]"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Variants (if no colors) */}
                {product.variants.edges.length > 1 && !hasColors && (
                  <div>
                    <label className="block text-xs md:text-sm font-light mb-2 md:mb-3 tracking-luxury uppercase text-stone">
                      בחר גרסה
                    </label>
                    <select
                      value={selectedVariant}
                      onChange={(e) => setSelectedVariant(e.target.value)}
                      className="w-full p-3 border border-sand bg-cream font-light text-sm focus:border-espresso focus:outline-none transition-luxury"
                    >
                      {product.variants.edges.map(({ node }) => (
                        <option key={node.id} value={node.id}>
                          {node.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* CTAs */}
                <div className="space-y-3" data-cta-section>
                  {renderCTAs(false)}
                </div>

                {/* Stock Status */}
                {currentVariant && (() => {
                  const cartQty = items.find((i) => i.variantId === currentVariant.id)?.quantity || 0;
                  const stockState = getVariantStockState({
                    availableForSale: currentVariant.availableForSale,
                    quantityAvailable: currentVariant.quantityAvailable,
                    cartQuantity: cartQty,
                  });
                  if (stockState === 'in_cart') {
                    return (
                      <div className="pt-2">
                        <p className="text-sm font-light text-espresso">{t('products.inYourCart')}</p>
                      </div>
                    );
                  }
                  if (stockState === 'sold_out') {
                    return (
                      <div className="pt-2 space-y-2">
                        <p className="text-sm font-light text-stone">{t('products.outOfStock')}</p>
                        <button className="text-xs font-light underline text-stone hover:text-espresso transition-colors">
                          {t('products.notifyWhenBack')}
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div className="pt-2">
                      <p className="text-sm font-light text-stone-dark">
                        {t('products.inStock')}
                        {currentVariant.quantityAvailable > 0 && (
                          <span className="text-stone"> • {currentVariant.quantityAvailable} {t('products.units')}</span>
                        )}
                      </p>
                    </div>
                  );
                })()}

                {/* Product Details */}
                <div className="pt-8 space-y-6 border-t border-sand">
                  {(() => {
                    const isBag = /bag|תיק/i.test(product.productType || '') ||
                      (!product.productType && !/wallet|belt|ארנק|חגור/i.test(product.title));
                    if (!isBag) return null;
                    const dims = parseProductDimensions(
                      product.descriptionHtml,
                      product.description
                    );
                    if (!dims || (dims.lengthCm == null && dims.widthCm == null && dims.heightCm == null)) {
                      return null;
                    }
                    const parts: string[] = [];
                    if (dims.lengthCm != null) parts.push(`${t('products.dimLength')}: ${dims.lengthCm} ס״מ`);
                    if (dims.widthCm != null) parts.push(`${t('products.dimWidth')}: ${dims.widthCm} ס״מ`);
                    if (dims.heightCm != null) parts.push(`${t('products.dimHeight')}: ${dims.heightCm} ס״מ`);
                    return (
                      <div className="space-y-2">
                        <h2 className="text-xs tracking-[0.18em] uppercase text-stone font-light">
                          {t('products.dimensions')}
                        </h2>
                        <p className="text-sm font-light text-stone-dark leading-relaxed">
                          {parts.join(' · ')}
                        </p>
                      </div>
                    );
                  })()}
                  {descriptionWithoutFirstLine && (
                    <div
                      className="product-description text-sm font-light text-stone-dark leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: descriptionWithoutFirstLine }}
                    />
                  )}

                  <div>
                    <h3 className="text-sm font-light tracking-luxury uppercase mb-3 pb-3 border-b border-sand">{t('products.shippingAndReturns')}</h3>
                    <p className="text-sm font-light text-stone-dark mb-2">
                      {t('products.freeShippingOver')}
                    </p>
                    <div className="flex gap-4 text-xs">
                      <Link href="/shipping" className="underline text-stone hover:text-espresso">
                        {t('products.shipping')}
                      </Link>
                      <Link href="/returns" className="underline text-stone hover:text-espresso">
                        {t('products.returns')}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {availableRelatedProducts.length > 0 && (
          <section className="mt-16 md:mt-24 overflow-hidden">
            <div className="border-t border-sand pt-10 md:pt-14 mb-8 md:mb-10 px-4">
              <div className="max-w-[1400px] mx-auto flex items-center justify-between">
                <h2 className="font-display text-xl md:text-2xl font-light text-espresso">
                  {t('products.related')}
                </h2>
                <div className="hidden md:flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (relatedScrollRef.current) {
                        const cardWidth = relatedScrollRef.current.querySelector('.related-card')?.clientWidth || 300;
                        relatedScrollRef.current.scrollBy({ left: -(cardWidth + 16), behavior: 'smooth' });
                      }
                    }}
                    className="w-9 h-9 border border-sand rounded-full flex items-center justify-center text-stone hover:text-espresso hover:border-espresso transition-all duration-300"
                    aria-label="Previous products"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => {
                      if (relatedScrollRef.current) {
                        const cardWidth = relatedScrollRef.current.querySelector('.related-card')?.clientWidth || 300;
                        relatedScrollRef.current.scrollBy({ left: cardWidth + 16, behavior: 'smooth' });
                      }
                    }}
                    className="w-9 h-9 border border-sand rounded-full flex items-center justify-center text-stone hover:text-espresso hover:border-espresso transition-all duration-300"
                    aria-label="Next products"
                  >
                    <ChevronLeft size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="relative px-4 md:px-8 max-w-[1400px] mx-auto pb-8">
              <div
                ref={relatedScrollRef}
                className="flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {availableRelatedProducts.slice(0, 8).map((relatedProduct) => (
                  <RelatedProductCard
                    key={relatedProduct.id}
                    relatedProduct={relatedProduct}
                    formatPrice={formatPrice}
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      
      {/* Floating Add to Cart - Mobile only */}
      {showFloatingCart && currentVariant && (() => {
        const cartQty = items.find((i) => i.variantId === currentVariant.id)?.quantity || 0;
        const stockState = getVariantStockState({
          availableForSale: currentVariant.availableForSale,
          quantityAvailable: currentVariant.quantityAvailable,
          cartQuantity: cartQty,
        });
        if (stockState === 'sold_out') return null;
        const isInCart = stockState === 'in_cart';
        const isDisabled = isInCart || isAddingToCart;
        const buttonLabel = isAddingToCart
          ? t('products.addedToCart')
          : isInCart
            ? t('products.inYourCart')
            : t('products.addToCart');
        const button = (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isDisabled}
            className={`text-white py-3 px-5 text-sm tracking-luxury uppercase font-light transition-luxury flex-shrink-0 flex items-center justify-center gap-2 ${
              isAddingToCart
                ? 'bg-emerald-600 cursor-wait'
                : 'bg-espresso hover:bg-espresso-light'
            } disabled:bg-sand disabled:text-stone disabled:cursor-not-allowed disabled:hover:bg-sand`}
          >
            {isAddingToCart ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                {t('products.addedToCart')}
              </>
            ) : (
              buttonLabel
            )}
          </button>
        );
        return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-sand bg-cream px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(44,36,32,0.06)]">
          <div className="mx-auto flex max-w-md items-center gap-3">
            <div className="min-w-0 flex-1">
              {promoPrice ? (
                <p className="flex items-baseline gap-2">
                  <span className="text-lg font-normal leading-none text-sale">₪{promoPrice}</span>
                  <span className="text-sm font-light text-stone line-through">₪{price}</span>
                </p>
              ) : (
                <p className="text-lg font-normal leading-none text-espresso">₪{price}</p>
              )}
              <p className="mt-1 truncate text-[11px] font-light text-stone">{t('products.purchaseTrustLine')}</p>
            </div>
            <a
              href={whatsappContactHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('products.whatsappContactCta')}
              className="flex h-11 w-11 shrink-0 items-center justify-center border border-sand-dark text-espresso"
            >
              <WhatsAppIcon className="h-5 w-5 text-[#128C7E]" />
            </a>
            {isInCart ? (
              <Tooltip content={t('products.inYourCart')} position="top">
                {button}
              </Tooltip>
            ) : (
              button
            )}
          </div>
        </div>
        );
      })()}
      
      <Toast show={showToast} message="נוסף לעגלה" showViewCart={true} />
      <Toast show={showStockToast} message={stockMessage} showViewCart={false} type="warning" />
      
      {/* Image Zoom Modal */}
      {showZoomModal && (
        <ImageZoomModal
          images={filteredImages.map(({ node }) => ({
            url: node.url,
            altText: node.altText,
          }))}
          initialIndex={zoomImageIndex}
          onClose={() => setShowZoomModal(false)}
        />
      )}
    </>
  );
}

