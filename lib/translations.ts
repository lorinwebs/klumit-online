export type Language = 'he' | 'en' | 'ru';

export interface Translations {
  // Header
  'header.home': string;
  'header.bags': string;
  'header.belts': string;
  'header.wallets': string;
  'header.springSummer2026': string;
  'header.products': string;
  'header.about': string;
  'header.contact': string;
  'header.talkToUs': string;
  'header.cart': string;
  'header.magazine': string;
  /** Full catalog (all products) */
  'header.shopAll': string;
  /** TaliaSol-style menu group: all bags with sub-categories */
  'header.allBags': string;
  /** Brands menu */
  'header.brands': string;
  /** New arrivals nav item */
  'header.new': string;
  /** Menu title in side drawer */
  'header.menu': string;
  /** Wordmark next to nav (Hebrew / Latin per language) */
  'header.brand': string;
  /** Sale nav item */
  'header.sale': string;
  /** Search button + input label */
  'header.search': string;
  'header.searchPlaceholder': string;

  // Home (Biasia-style homepage)
  'home.announcement': string;
  'home.marquee1': string;
  'home.marquee2': string;
  'home.marquee3': string;
  'home.marquee4': string;
  'home.heroEyebrow': string;
  'home.heroTitle': string;
  'home.heroTitleItalic': string;
  'home.heroDescription': string;
  'home.heroCta': string;
  'home.heroCtaSupport': string;
  'home.heroCtaStore': string;
  'home.heroSupportMessage': string;
  'home.categoryEyebrow': string;
  'home.categoryTitle': string;
  'home.categoryTitleEm': string;
  'home.categoryShop': string;
  'home.editorialEyebrow': string;
  'home.editorialSince': string;
  'home.editorialTagline': string;
  'home.editorialYearsLabel': string;
  'home.editorialExclusiveLabel': string;
  'home.editorialImageCaption': string;
  'home.editorialArchive': string;
  'home.editorialBody': string;
  'home.editorialCta': string;
  'home.editorialCtaBlog': string;
  'home.editorialImageAlt': string;
  'home.productsEyebrow': string;
  'home.productsTitle': string;
  'home.productsTitleEm': string;
  'home.brandLeatherEyebrow': string;
  'home.brandLeatherTitle': string;
  'home.brandLeatherBody': string;
  'home.brandLeatherCta': string;
  'home.brandOtherEyebrow': string;
  'home.brandOtherTitle': string;
  'home.brandOtherBody': string;
  'home.brandOtherCta': string;
  'home.newsletterEyebrow': string;
  'home.newsletterTitle': string;
  'home.newsletterTitleEm': string;
  'home.newsletterPlaceholder': string;
  'home.newsletterSubmit': string;
  'home.newsletterSuccess': string;
  'home.newsletterError': string;

  // Hero
  'hero.title': string;
  'hero.description': string;
  'hero.cta': string;
  'hero.newTag': string;
  
  // Value Props
  'value.customerService': string;
  'value.customerServiceDetail': string;
  'value.freeShipping': string;
  'value.freeShippingDetail': string;
  'value.physicalStore': string;
  'value.physicalStoreDetail': string;
  'value.italianLeather': string;
  'value.italianLeatherDetail': string;
  'value.securePayment': string;
  'value.securePaymentDetail': string;
  
  // Products
  'products.filter': string;
  'products.sort': string;
  'products.clear': string;
  'products.newest': string;
  'products.priceLowHigh': string;
  'products.priceHighLow': string;
  'products.newTag': string;
  'products.noProducts': string;
  'products.viewAll': string;
  'products.shopWallets': string;
  'products.shopBelts': string;
  'products.shopBags': string;
  'products.productCount': string;
  'products.categoryIntroBags': string;
  'products.categoryIntroBelts': string;
  'products.categoryIntroWallets': string;
  'products.categoryIntroSs26': string;
  'products.categoryIntroSale': string;
  'products.categoryIntroAll': string;
  'products.shopSpringSummer2026': string;
  'products.addToCart': string;
  'products.outOfStock': string;
  'products.addedToCart': string;
  'products.stockWarning': string;
  'products.stockLeft': string;
  'products.description': string;
  'products.related': string;
  'products.shareViaWhatsApp': string;
  /** Trust microcopy above add-to-cart */
  'products.purchaseTrustLine': string;
  /** Short chips under the price on the product page */
  'products.trustLeather': string;
  'products.trustShipping': string;
  'products.trustReturns': string;
  'products.trustPayment': string;
  /** Shown next to a sale price, before the shekel amount */
  'products.youSave': string;
  /** Link label — WhatsApp for pre-purchase questions */
  'products.whatsappContactCta': string;
  /** Last unit(s) already held in the shopper's cart */
  'products.inYourCart': string;
  'products.materialLeather': string;
  'products.materialFaux': string;
  'products.color': string;
  'products.size': string;
  'products.notifyWhenBack': string;
  'products.units': string;
  'products.zoomIn': string;
  'products.zoomOut': string;
  'products.close': string;
  'products.previousImage': string;
  'products.nextImage': string;
  'products.zoomInstructions': string;
  'products.wheelZoom': string;
  'products.dragMove': string;
  'products.galleryScrollHint': string;
  'products.gallerySwipeHint': string;
  'products.noProductsInCategory': string;
  'products.resetFilters': string;
  'products.addToCartShort': string;
  'products.soldOut': string;
  'products.sale': string;
  'products.quickView': string;
  'products.addingToCart': string;
  'products.includingVAT': string;
  'products.inStock': string;
  'products.shippingAndReturns': string;
  'products.freeShippingOver': string;
  'products.shipping': string;
  'products.returns': string;
  'products.recommended': string;
  'products.complementaryCollection': string;
  'products.allProducts': string;
  
  // About Page
  'about.ourStory': string;
  'about.ourHeritage': string;
  'about.heritageText1': string;
  'about.heritageText2': string;
  'about.heritageText3': string;
  'about.image1Alt': string;
  'about.image1Caption': string;
  'about.image2Alt': string;
  'about.image2Caption': string;
  'about.image3Alt': string;
  'about.image3Caption': string;
  'about.exclusiveText': string;
  'about.collectionsText': string;
  'about.ourFamily': string;
  'about.whatMakesUsUnique': string;
  'about.whatMakesUsUniqueTitle': string;
  'about.brandSelection': string;
  'about.brandSelectionText': string;
  'about.fashionAlignment': string;
  'about.fashionAlignmentText': string;
  'about.serviceStandard': string;
  'about.serviceStandardText': string;
  'about.ourCommitment': string;
  'about.ourCommitmentTitle': string;
  'about.commitmentText': string;
  
  // Shipping Page
  'shipping.title': string;
  'shipping.deliveryTimes': string;
  'shipping.deliveryTimesText': string;
  'shipping.costs': string;
  'shipping.freeShippingOver': string;
  'shipping.homeDelivery': string;
  'shipping.pickup': string;
  'shipping.pickupPrice': string;
  'shipping.tracking': string;
  'shipping.trackingText': string;
  'shipping.moreQuestions': string;
  'shipping.moreQuestionsText': string;
  
  // Returns Page
  'returns.title': string;
  'returns.intro': string;
  'returns.conditions': string;
  'returns.conditionsText': string;
  'returns.conditionNew': string;
  'returns.conditionTag': string;
  'returns.conditionInspection': string;
  'returns.cancellation': string;
  'returns.cancellationText': string;
  'returns.cancellationFee': string;
  'returns.cancellationProcessing': string;
  'returns.cancellationShipping': string;
  'returns.exchange': string;
  'returns.exchangeText': string;
  'returns.exchangeTime': string;
  'returns.exchangeSale': string;
  'returns.process': string;
  'returns.processNote': string;
  'returns.processWhatsApp': string;
  'returns.processOptions': string;
  'returns.processPhysical': string;
  'returns.processCourier': string;
  'returns.notes': string;
  'returns.noteMinPrice': string;
  'returns.noteAccessories': string;
  'returns.noteWarranty': string;
  
  // Terms Page
  'terms.title': string;
  'terms.introduction': string;
  'terms.introductionText': string;
  'terms.websiteUse': string;
  'terms.websiteUseText': string;
  'terms.websiteUseCopyright': string;
  'terms.websiteUseIllegal': string;
  'terms.websiteUseUnauthorized': string;
  'terms.orders': string;
  'terms.ordersText': string;
  'terms.ordersUnavailable': string;
  'terms.ordersPriceError': string;
  'terms.ordersTechnical': string;
  'terms.prices': string;
  'terms.pricesText': string;
  'terms.copyright': string;
  'terms.copyrightText': string;
  'terms.delivery': string;
  'terms.deliveryText': string;
  'terms.deliveryFree': string;
  'terms.deliveryHome': string;
  'terms.deliveryTracking': string;
  'terms.deliveryLink': string;
  'terms.ageLimit': string;
  'terms.ageLimitText': string;
  'terms.liability': string;
  'terms.liabilityText': string;
  'terms.liabilityDisclaimer': string;
  'terms.liabilityMisuse': string;
  'terms.liabilityDataLoss': string;
  'terms.liabilityTechnical': string;
  'terms.liabilityDelivery': string;
  'terms.liabilityWarranty': string;
  'terms.cancellation': string;
  'terms.cancellationText': string;
  'terms.cancellationProcess': string;
  'terms.cancellationRefund': string;
  'terms.cancellationShipping': string;
  'terms.cancellationLink': string;
  'terms.privacy': string;
  'terms.privacyText': string;
  'terms.privacyOrder': string;
  'terms.privacySupport': string;
  'terms.privacyUpdates': string;
  'terms.privacyImprove': string;
  'terms.privacyNoShare': string;
  'terms.privacySecure': string;
  'terms.privacyLink': string;
  'terms.changes': string;
  'terms.changesText': string;
  'terms.law': string;
  'terms.lawText': string;
  'terms.contact': string;
  'terms.contactText': string;
  'terms.companyName': string;
  'terms.address': string;
  'terms.phone': string;
  'terms.fax': string;
  'terms.email': string;
  
  // Privacy Page
  'privacy.title': string;
  'privacy.introduction': string;
  'privacy.introductionText': string;
  'privacy.lastUpdated': string;
  'privacy.whatWeCollect': string;
  'privacy.whatWeCollectText': string;
  'privacy.personalInfo': string;
  'privacy.paymentInfo': string;
  'privacy.technicalInfo': string;
  'privacy.usageInfo': string;
  'privacy.howWeUse': string;
  'privacy.howWeUseText': string;
  'privacy.useOrder': string;
  'privacy.useSupport': string;
  'privacy.useUpdates': string;
  'privacy.useImprove': string;
  'privacy.useSecurity': string;
  'privacy.sharing': string;
  'privacy.sharingText': string;
  'privacy.sharingLegal': string;
  'privacy.sharingConsent': string;
  'privacy.sharingServices': string;
  'privacy.sharingServicesText': string;
  'privacy.security': string;
  'privacy.securityText': string;
  'privacy.rights': string;
  'privacy.rightsText': string;
  'privacy.rightView': string;
  'privacy.rightCorrect': string;
  'privacy.rightDelete': string;
  'privacy.rightObject': string;
  'privacy.rightWithdraw': string;
  'privacy.rightsContact': string;
  'privacy.cookies': string;
  'privacy.cookiesText': string;
  'privacy.changes': string;
  'privacy.changesText': string;
  'privacy.contact': string;
  'privacy.contactText': string;
  'privacy.companyName': string;
  'privacy.address': string;
  'privacy.phone': string;
  'privacy.fax': string;
  'privacy.email': string;
  
  // Accessibility Page
  'accessibility.title': string;
  'accessibility.commitment': string;
  'accessibility.commitmentText': string;
  'accessibility.actions': string;
  'accessibility.actionKeyboard': string;
  'accessibility.actionScreenReader': string;
  'accessibility.actionAlt': string;
  'accessibility.actionHeadings': string;
  'accessibility.actionContrast': string;
  'accessibility.actionSkip': string;
  'accessibility.actionForms': string;
  'accessibility.actionErrors': string;
  'accessibility.keyboard': string;
  'accessibility.keyboardTab': string;
  'accessibility.keyboardShiftTab': string;
  'accessibility.keyboardEnter': string;
  'accessibility.keyboardEscape': string;
  'accessibility.browsers': string;
  'accessibility.browsersText': string;
  'accessibility.contact': string;
  'accessibility.contactText': string;
  'accessibility.contactEmail': string;
  'accessibility.contactPhone': string;
  'accessibility.update': string;
  'accessibility.updateText': string;
  
  // Product Details
  'products.technicalSpecs': string;
  'products.designDetails': string;
  'products.closureFit': string;
  'products.qualityFinish': string;
  'products.dimensions': string;
  'products.dimLength': string;
  'products.dimWidth': string;
  'products.dimHeight': string;
  
  // Membership
  'membership.topBar': string;
  'membership.discount': string;
  'membership.firstPurchase': string;

  // Promotion pop-up (components/PromoPopup.tsx)
  'promo.title': string;
  'promo.withCode': string;
  'promo.copy': string;
  'promo.copied': string;
  'promo.terms': string;
  'promo.continue': string;
  'promo.close': string;
  
  // Accessibility Links
  'skipToMain': string;
  
  // Footer
  'footer.brand': string;
  'footer.brandDesc': string;
  'footer.site': string;
  'footer.shop': string;
  'footer.home': string;
  'footer.products': string;
  'footer.cart': string;
  'footer.myAccount': string;
  'footer.contact': string;
  'footer.about': string;
  'footer.shipping': string;
  'footer.returns': string;
  'footer.faq': string;
  'footer.terms': string;
  'footer.privacy': string;
  'footer.accessibility': string;
  'footer.magazine': string;
  'footer.viewersNow': string;
  'footer.viewersOnSite': string;
  'footer.copyright': string;
  'footer.address': string;
  'footer.addressDetails': string;
  'footer.hours': string;
  'footer.hoursDetails': string;
  'footer.fax': string;
  'footer.phone': string;
  'footer.whatsapp': string;
  'footer.email': string;
  'footer.pciSecure': string;
  'footer.accessibilityButton': string;
  'footer.kClubTitle': string;
  'footer.kClubTagline': string;
  'footer.firstName': string;
  'footer.lastName': string;
  'footer.phoneField': string;
  'footer.emailField': string;
  'footer.consent': string;
  'footer.join': string;
  'footer.joinSuccess': string;
  'footer.joinError': string;
  'footer.errorFirstName': string;
  'footer.errorLastName': string;
  'footer.errorEmail': string;
  'footer.errorEmailInvalid': string;
  'footer.errorPhone': string;
  'footer.errorPhoneInvalid': string;
}

export const translations: Record<Language, Translations> = {
  he: {
    // Header
    'header.home': 'בית',
    'header.bags': 'תיקים',
    'header.belts': 'חגורות',
    'header.wallets': 'ארנקים',
    'header.springSummer2026': 'אביב-קיץ 2026',
    'header.products': 'מוצרים',
    'header.about': 'אודות',
    'header.contact': 'יצירת קשר',
    'header.talkToUs': 'דברו איתנו!',
    'header.cart': 'סל קניות',
    'header.magazine': 'המגזין',
    'header.shopAll': 'כל המוצרים',
    'header.allBags': 'כל התיקים',
    'header.brands': 'מותגים',
    'header.new': 'חדש',
    'header.menu': 'תפריט',
    'header.brand': 'KLUMIT',
    'header.sale': 'סייל',
    'header.search': 'חיפוש',
    'header.searchPlaceholder': 'חיפוש תיקים, ארנקים, מותגים...',

    // Home (Biasia-style)
    'home.announcement': 'משלוח חינם בהזמנות מעל ₪500 · שירות אישי · Renato Angi מעור אמיתי',
    'home.marquee1': 'חדש באתר',
    'home.marquee2': 'Renato Angi · Carlino Group',
    'home.marquee3': 'אביב–קיץ 2026',
    'home.marquee4': 'יבוא בלעדי מאיטליה',
    'home.heroEyebrow': 'חורף 2026',
    'home.heroTitle': 'תיקים יוקרתיים מאיטליה',
    'home.heroTitleItalic': '',
    'home.heroDescription': 'תיקים, חגורות וארנקים מאיטליה - במחירים מהיבואן לצרכן',
    'home.heroCta': 'לצפייה בקולקציה',
    'home.heroCtaSupport': 'שירות לקוחות',
    'home.heroCtaStore': 'ניווט לחנות',
    'home.heroSupportMessage': 'היי, הגעתי מהאתר ואשמח לעזרה',
    'home.categoryEyebrow': 'קנו לפי קטגוריה',
    'home.categoryTitle': 'נבחרו במיוחד',
    'home.categoryTitleEm': 'בשבילך',
    'home.categoryShop': 'לקנייה',
    'home.editorialEyebrow': 'המורשת שלנו',
    'home.editorialSince': 'מאז',
    'home.editorialTagline': 'אותה מחויבות לאיכות.',
    'home.editorialYearsLabel': 'שנות יבוא מאיטליה',
    'home.editorialExclusiveLabel': 'ייצוג בלעדי בישראל',
    'home.editorialImageCaption': 'כיכר אתרים, תל אביב',
    'home.editorialArchive': 'מהארכיון',
    'home.editorialBody': 'קלומית מייבאת באופן בלעדי את המותגים המובילים מאיטליה. כל פריט נבחר בקפידה, כדי שתיק הנשיאה שלך ילווה אותך שנים.',
    'home.editorialCta': 'אודות קלומית',
    'home.editorialCtaBlog': 'למגזין',
    'home.editorialImageAlt': 'כיכר אתרים בתל אביב, צילום היסטורי בשחור־לבן',
    'home.productsEyebrow': 'קולקציה נבחרת',
    'home.productsTitle': 'חדש באתר',
    'home.productsTitleEm': '',
    'home.brandLeatherEyebrow': 'עור אמיתי',
    'home.brandLeatherTitle': 'Renato Angi',
    'home.brandLeatherBody': 'קולקציית עור איטלקי אמיתי — היבואן הבלעדי בישראל.',
    'home.brandLeatherCta': 'לקולקציה',
    'home.brandOtherEyebrow': 'מותגים נוספים',
    'home.brandOtherTitle': 'Mario Valentino ועוד',
    'home.brandOtherBody': 'החומר מצוין בכל עמוד מוצר — עור אמיתי או דמוי עור.',
    'home.brandOtherCta': 'לצפייה',
    'home.newsletterEyebrow': 'מועדון הלקוחות',
    'home.newsletterTitle': 'הישארו',
    'home.newsletterTitleEm': 'בקשר',
    'home.newsletterPlaceholder': 'כתובת אימייל',
    'home.newsletterSubmit': 'הרשמה',
    'home.newsletterSuccess': 'תודה! ניצור קשר בקרוב.',
    'home.newsletterError': 'אירעה שגיאה, נסו שוב.',

    // Hero
    'hero.title': 'קולקציית 2026',
    'hero.description': 'תיקים יוקרתיים מאיטליה. עיצובים חדשים מ-RENATO ANGI ו-CARLINO GROUP — החומר מצוין בכל מוצר',
    'hero.cta': 'הסיפור שלנו',
    'hero.newTag': 'נחתה באתר',
    
    // Value Props
    'value.customerService': 'שירות לקוחות',
    'value.customerServiceDetail': '054-990-3139 (וואטסאפ)',
    'value.freeShipping': 'משלוח חינם',
    'value.freeShippingDetail': 'בהזמנות מעל ₪500',
    'value.physicalStore': 'חנות פיזית',
    'value.physicalStoreDetail': 'גאולה 45, תל אביב',
    'value.italianLeather': 'Renato Angi',
    'value.italianLeatherDetail': 'עור אמיתי · מאז 1983',
    'value.securePayment': 'תשלום מאובטח',
    'value.securePaymentDetail': '100% הגנה על הפרטים',
    
    // Products
    'products.filter': 'סינון',
    'products.sort': 'מיון',
    'products.clear': 'נקה',
    'products.newest': 'חדשים ביותר',
    'products.priceLowHigh': 'מחיר: נמוך לגבוה',
    'products.priceHighLow': 'מחיר: גבוה לנמוך',
    'products.newTag': 'חדש',
    'products.noProducts': 'לא נמצאו מוצרים',
    'products.viewAll': 'לכל הקולקציה',
    'products.shopWallets': 'כל הארנקים',
    'products.shopBelts': 'כל החגורות',
    'products.shopBags': 'כל התיקים',
    'products.shopSpringSummer2026': 'קולקציית סתיו-חורף 26/27',
    'products.productCount': 'מוצרים',
    'products.categoryIntroBags': 'תיקים יוקרתיים מאיטליה — Renato Angi מעור אמיתי ומותגים נוספים לפי המצוין בכל מוצר.',
    'products.categoryIntroBelts': 'חגורות איטלקיות בעיצוב קלאסי — השלמה מושלמת ללוק.',
    'products.categoryIntroWallets': 'ארנקים קומפקטיים מעור — מפרט מלא ומידות בכל עמוד מוצר.',
    'products.categoryIntroSs26': 'קולקציית הסתיו-חורף החדשה — עיצובים שנחתו זה עתה מאיטליה.',
    'products.categoryIntroSale': 'מבצעים והנחות על תיקים ופריטי אופנה נבחרים.',
    'products.categoryIntroAll': 'כל הקולקציה במקום אחד — תיקים, חגורות וארנקים מאיטליה.',
    'products.addToCart': 'הוסף לסל',
    'products.outOfStock': 'אזל מהמלאי',
    'products.addedToCart': 'הוסף לעגלה',
    'products.stockWarning': 'נותרו רק',
    'products.stockLeft': 'יחידות במלאי',
    'products.description': 'תיאור',
    'products.related': 'מוצרים דומים',
    'products.shareViaWhatsApp': 'שתפו בוואטסאפ',
    'products.purchaseTrustLine': 'משלוח חינם מעל ₪500 · תשלום מאובטח',
    'products.trustLeather': 'עור איטלקי',
    'products.trustShipping': 'משלוח חינם מעל ₪500',
    'products.trustReturns': 'החלפה תוך 14 יום',
    'products.trustPayment': 'תשלום מאובטח',
    'products.youSave': 'חיסכון',
    'products.whatsappContactCta': 'ייעוץ בוואטסאפ',
    'products.inYourCart': 'נמצא בסל שלך',
    'products.materialLeather': 'עור אמיתי',
    'products.materialFaux': 'דמוי עור',
    'products.color': 'צבע',
    'products.size': 'גודל',
    'products.notifyWhenBack': 'הודיעו לי כשחוזר',
    'products.units': 'יחידות',
    'products.zoomIn': 'הגדל',
    'products.zoomOut': 'הקטן',
    'products.close': 'סגור',
    'products.previousImage': 'תמונה קודמת',
    'products.nextImage': 'תמונה הבאה',
    'products.zoomInstructions': 'לחץ + או - להגדלה/הקטנה',
    'products.wheelZoom': 'גלגל העכבר לזום',
    'products.dragMove': 'גרור להזזת התמונה',
    'products.galleryScrollHint': 'גלול למטה לעוד תמונות',
    'products.gallerySwipeHint': 'החליקו לצדדים בין התמונות',
    'products.noProductsInCategory': 'לא נמצאו מוצרים בקטגוריה זו',
    'products.resetFilters': 'נקה סינונים',
    'products.addToCartShort': 'הוספה לסל',
    'products.soldOut': 'אזל מהמלאי',
    'products.sale': 'סייל',
    'products.quickView': 'צפייה מהירה',
    'products.addingToCart': 'נוסף לעגלה',
    'products.includingVAT': 'כולל מע״מ',
    'products.inStock': 'במלאי',
    'products.shippingAndReturns': 'משלוחים והחזרות',
    'products.freeShippingOver': 'משלוח חינם מעל ₪500 · החזרה 14 יום · מוצרי מבצע: 48 שעות',
    'products.shipping': 'משלוחים',
    'products.returns': 'החזרות',
    'products.recommended': 'מומלץ',
    'products.complementaryCollection': 'הקולקציה המשלימה',
    'products.allProducts': 'לכל המוצרים',
    
    // About Page
    'about.ourStory': 'הסיפור שלנו',
    'about.ourHeritage': 'המורשת שלנו',
    'about.heritageText1': 'סיפורה של חברת "קלומית", בבעלות משה חייט, מתחיל לפני למעלה מ-40 שנה. כמי שצמח מתוך עולם האופנה הישראלי, זיהה משה את הצורך בחיבור בין הקהל המקומי לבין הסטנדרט הבינלאומי הגבוה ביותר – אומנות העור האיטלקית המסורתית.',
    'about.heritageText2': 'במהלך עשורים של פעילות, הפכה קלומית לאחת החברות הוותיקות והמוערכות בישראל בתחום ייבוא אביזרי האופנה. אנו מתמחים ביבוא של תיקים וארנקים ממותגים איטלקיים מובילים, מתוך אמונה שכל תיק הוא לא רק אביזר, אלא ביטוי של מורשת, איכות וסטייל אישי.',
    'about.heritageText3': 'הקולקציות שלנו משקפות את המסורת האיטלקית העתיקה, המשולבת עם עיצוב עכשווי ופונקציונלי. כל פריט שאנו מייבאים עובר בחירה קפדנית כדי להבטיח איכות ללא פשרות.',
    'about.image1Alt': 'משה חייט וללו קורילנו',
    'about.image1Caption': 'משה חייט וללו קורילנו, הנשיא של Carlino Group',
    'about.image2Alt': 'משה חייט',
    'about.image2Caption': 'משה חייט עם פליפו אנג\'י הבן של Renato Angi והמנהל בפועל של החברה',
    'about.image3Alt': 'משה חייט עם הבעלים של Renato Angi',
    'about.image3Caption': 'משה חייט עם רנטו האנגי הבעלים של Renato Angi',
    'about.exclusiveText': 'כיבואנים הבלעדיים בישראל של מותגי RENATO ANGI ו-CARLINO GROUP, אנו מביאים אליכם את מיטב האומנות האיטלקית – תיקים יוקרתיים המגיעים היישר מאיטליה. קולקציית Renato Angi מעור איטלקי אמיתי; במוצרי מותגים אחרים החומר מצוין בעמוד המוצר.',
    'about.collectionsText': 'הקולקציות שלנו משקפות את המסורת האיטלקית העתיקה, המשולבת עם עיצוב עכשווי ופונקציונלי. כל פריט שאנו מייבאים עובר בחירה קפדנית כדי להבטיח איכות ללא פשרות.',
    'about.ourFamily': 'המשפחה שלנו, התיק שלכם',
    'about.whatMakesUsUnique': 'מה שמייחד אותנו',
    'about.whatMakesUsUniqueTitle': 'מה שמייחד אותנו',
    'about.brandSelection': 'נבחרת מותגים',
    'about.brandSelectionText': 'ייצוג בלעדי של בתי אופנה איטלקיים מובילים כמו RENATO ANGI ו-CARLINO GROUP.',
    'about.fashionAlignment': 'התאמה לצו האופנה',
    'about.fashionAlignmentText': 'עדכון מתמיד של הקולקציות בהתאם למגמות הבינלאומיות, תוך שמירה על עיצוב קלאסי על-זמני.',
    'about.serviceStandard': 'סטנדרט שירות',
    'about.serviceStandardText': 'הפצה רחבה לחנויות בוטיק ויוקרה, המבוססת על מקצועיות ואמינות ללא פשרות.',
    'about.ourCommitment': 'המחויבות שלנו',
    'about.ourCommitmentTitle': 'המחויבות שלנו',
    'about.commitmentText': 'אנו מתחייבים להעניק לך חווית קנייה יוצאת דופן ותיק שילווה אותך שנים רבות. כל תיק שאנו מייבאים הוא ביטוי לאהבתנו לאומנות העור ולמסורת האיטלקית המפוארת.',
    
    // Shipping Page
    'shipping.title': 'משלוחים',
    'shipping.deliveryTimes': 'זמני משלוח',
    'shipping.deliveryTimesText': 'משלוח עד הבית מהיום למחר: הזמנה שאושרה היום מגיעה ביום העסקים הבא.',
    'shipping.costs': 'עלויות משלוח',
    'shipping.freeShippingOver': 'משלוח חינם להזמנות מעל ₪500',
    'shipping.homeDelivery': 'משלוח עד הבית:',
    'shipping.pickup': 'איסוף עצמי מהחנות בגאולה 45, תל אביב (א׳–ה׳ 10:00–17:00), בתשלום באתר:',
    'shipping.pickupPrice': 'חינם',
    'shipping.tracking': 'מעקב אחר משלוח',
    'shipping.trackingText': 'לאחר ביצוע ההזמנה, תקבלו אימייל עם מספר מעקב. תוכלו לעקוב אחר סטטוס המשלוח דרך הקישור באימייל או באזור האישי שלכם.',
    'shipping.moreQuestions': 'שאלות נוספות',
    'shipping.moreQuestionsText': 'לשאלות בנושא משלוחים, צרו קשר בוואטסאפ:',
    
    // Returns Page
    'returns.title': 'מדיניות החזרות והחלפות',
    'returns.intro': 'אנחנו רוצות שתהיי מרוצה מהרכישה. אם בכל זאת תרצי להחליף או להחזיר — הנה המדיניות בשפה ברורה, בהתאם לחוק הגנת הצרכן:',
    'returns.conditions': 'תנאי סף לביצוע החלפה או החזרה',
    'returns.conditionsText': 'כל בקשה להחלפה או החזרה תיבחן אם המוצר עומד בתנאים הבאים:',
    'returns.conditionNew': 'המוצר חדש לחלוטין, לא נעשה בו שימוש, לא נפגם, ובאריזתו המקורית.',
    'returns.conditionTag': 'התווית המקורית מחוברת למוצר ולא הוסרה.',
    'returns.conditionInspection': 'בדיקת תקינות: כל פריט שחוזר עובר בדיקה. מוצר שיגיע עם ריח של בושם או סיגריות, סימני איפור, או בלי האריזה המקורית (כולל מגני פלסטיק על אבזמים אם היו) — לא יתקבל ויוחזר אליך, ועלות המשלוח תחול עלייך.',
    'returns.cancellation': 'החזר כספי (ביטול עסקה)',
    'returns.cancellationText': 'ניתן לבטל עסקה לקבלת החזר כספי תוך 14 ימים מקבלת המוצר. שימי לב לניכויים הקבועים בחוק:',
    'returns.cancellationFee': 'דמי ביטול: 5% ממחיר המוצר או ₪100 — הנמוך מביניהם (לפי חוק).',
    'returns.cancellationProcessing': 'עמלת סליקה: אם שילמת בכרטיס אשראי, עשויה להיות מנוכה גם עמלת הסליקה שנגבתה בפועל (עד 2.5%).',
    'returns.cancellationShipping': 'משלוחים: דמי המשלוח המקוריים (אם שולמו) אינם מוחזרים. עלות השילוח חזרה אלינו חלה עלייך.',
    'returns.exchange': 'החלפה או שובר זיכוי (המסלול המומלץ)',
    'returns.exchangeText': 'כדי להימנע מדמי ביטול ועמלות סליקה, אפשר להחליף את הפריט או לקבל שובר זיכוי בשווי מלא של המוצר.',
    'returns.exchangeTime': 'החלפה או זיכוי: תוך 14 יום מקבלת הפריט (מוצרים במחיר מלא).',
    'returns.exchangeSale': 'מוצרי מבצע / Outlet: החלפה או זיכוי תוך 48 שעות מקבלת הפריט בלבד.',
    'returns.process': 'איך מבצעים החזרה או החלפה',
    'returns.processNote': 'חשוב: כל החזרה או החלפה דורשת תיאום מראש עם שירות הלקוחות.',
    'returns.processWhatsApp': 'פתיחת בקשה בוואטסאפ: 054-990-3139 — נאשר ונלווה אותך בתהליך.',
    'returns.processOptions': 'אחרי האישור אפשר:',
    'returns.processPhysical': 'להגיע לשואו־רום בגאולה 45, תל אביב — בתיאום מראש.',
    'returns.processCourier': 'לתאם שליח שיאסוף את הפריט בעלות ₪29.90 (מקוזזת מהזיכוי/ההחזר).',
    'returns.notes': 'דגשים נוספים',
    'returns.noteMinPrice': 'אין החזר כספי על מוצר שערכו נמוך מ־₪50.',
    'returns.noteAccessories': 'אביזרים שהוצאו מאריזתם אינם ניתנים להחזרה.',
    'returns.noteWarranty': 'אין אחריות על איבוד או נפילה של אבנים, ניטים או אבזמים דקורטיביים לאחר שימוש.',
    
    // Terms Page
    'terms.title': 'תקנון',
    'terms.introduction': 'הקדמה',
    'terms.introductionText': 'ברוכים הבאים לאתר קלומית. השימוש באתר זה כפוף לתנאים המפורטים להלן. שימוש באתר מהווה הסכמה מלאה לתנאים אלה.',
    'terms.websiteUse': 'שימוש באתר',
    'terms.websiteUseText': 'אתם מתחייבים להשתמש באתר למטרות חוקיות בלבד ולא:',
    'terms.websiteUseCopyright': 'להפר זכויות יוצרים או זכויות קניין רוחני אחרות',
    'terms.websiteUseIllegal': 'להעלות או להפיץ תוכן מזיק, פוגעני או בלתי חוקי',
    'terms.websiteUseUnauthorized': 'לנסות לגשת לאזורים מוגנים באתר ללא הרשאה',
    'terms.orders': 'הזמנות ותשלומים',
    'terms.ordersText': 'כל הזמנה באתר כפופה לאישור שלנו. אנו שומרים לעצמנו את הזכות לבטל הזמנה בכל עת, כולל במקרים של:',
    'terms.ordersUnavailable': 'חוסר זמינות של המוצר',
    'terms.ordersPriceError': 'שגיאה במחיר המוצר',
    'terms.ordersTechnical': 'בעיות טכניות או אבטחה',
    'terms.prices': 'מחירים',
    'terms.pricesText': 'כל המחירים באתר מצוינים בשקלים חדשים (₪) וכוללים מע"מ, אלא אם צוין אחרת. אנו שומרים לעצמנו את הזכות לשנות מחירים בכל עת ללא הודעה מוקדמת.',
    'terms.copyright': 'זכויות יוצרים',
    'terms.copyrightText': 'כל התוכן באתר, כולל טקסטים, תמונות, לוגואים ועיצוב, מוגן בזכויות יוצרים וקניין רוחני. אסור להעתיק, לשכפל או להשתמש בתוכן ללא רשות מפורשת בכתב.',
    'terms.delivery': 'מדיניות אספקת המוצר/שירות',
    'terms.deliveryText': 'המוצרים יישלחו ללקוח באמצעות חברת שליחויות מוכרת. זמן המשלוח המקסימלי מהרגע שבו בוצעה הרכישה ועד הגעת המוצר ליעד הוא עד 14 ימי עסקים.',
    'terms.deliveryFree': 'משלוח חינם מוצע להזמנות מעל 500 ₪. בהזמנה בסכום נמוך יותר משלוח עד הבית עולה 19 ₪. המשלוח מגיע מהיום למחר, ביום העסקים הבא לאחר אישור ההזמנה.',
    'terms.deliveryHome': 'משלוח עד הבית',
    'terms.deliveryTracking': 'לאחר ביצוע ההזמנה, תקבלו אימייל עם מספר מעקב למעקב אחר סטטוס המשלוח.',
    'terms.deliveryLink': 'לפרטים נוספים, עיינו בעמוד משלוחים.',
    'terms.ageLimit': 'הגבלת גיל',
    'terms.ageLimitText': 'רכישה באשראי באתר זה מותרת רק למי שגילו 18 שנים ומעלה. בעת ביצוע רכישה, אתם מאשרים כי גילכם הוא 18 שנים ומעלה וכי יש לכם את הזכות החוקית לבצע את הרכישה. אנו שומרים לעצמנו את הזכות לבטל הזמנות אם יתברר שהרוכש אינו עומד בדרישות הגיל.',
    'terms.liability': 'אחריות בית העסק',
    'terms.liabilityText': 'אנו עושים כמיטב יכולתנו להציג מידע מדויק על המוצרים. עם זאת, איננו אחראים לשגיאות או אי-דיוקים במידע המוצג באתר.',
    'terms.liabilityDisclaimer': 'החברה ו/או מי מטעמה לא יהיו אחראים לכל נזק ישיר ו/או עקיף שיגרם כתוצאה משימוש בשירות ו/או שימוש במוצר שנרכש באתר, לרבות אך לא רק:',
    'terms.liabilityMisuse': 'נזקים הנובעים משימוש לא תקין במוצר',
    'terms.liabilityDataLoss': 'נזקים הנובעים מאובדן מידע או נתונים',
    'terms.liabilityTechnical': 'נזקים הנובעים מבעיות טכניות או תקלות באתר',
    'terms.liabilityDelivery': 'נזקים הנובעים מעיכובים במשלוח או אובדן משלוח',
    'terms.liabilityWarranty': 'האחריות על המוצרים מוגבלת לתקופת האחריות שצוינה על ידי היצרן בלבד.',
    'terms.cancellation': 'תנאים לביטול עסקה',
    'terms.cancellationText': 'ביטול עסקה יתבצע על-פי חוק הגנת הצרכן, התשמ"א-1981. ניתן לבטל עסקה בתוך 14 ימים מיום קבלת המוצר או מיום ביצוע הרכישה, לפי המאוחר מביניהם.',
    'terms.cancellationProcess': 'על מנת לבטל עסקה, יש לשלוח הודעה בכתב (במייל או בדואר) לחברה. המוצר חייב להיות במצבו המקורי, ללא שימוש, עם כל התוויות והאריזה המקורית.',
    'terms.cancellationRefund': 'לאחר ביטול העסקה, החברה תחזיר ללקוח את סכום התשלום בתוך 14 ימים מיום קבלת המוצר בחזרה או מיום קבלת ההודעה על הביטול, לפי המאוחר מביניהם.',
    'terms.cancellationShipping': 'עלויות המשלוח לא יוחזרו ללקוח, אלא אם בוטלה העסקה מסיבה הקשורה לחברה.',
    'terms.cancellationLink': 'לפרטים נוספים, עיינו בעמוד החזרות.',
    'terms.privacy': 'מדיניות פרטיות',
    'terms.privacyText': 'הגנת הפרטיות שלכם חשובה לנו. כל המידע שאתם מספקים לנו נשמר בצורה מאובטחת ומשמש רק למטרות הבאות:',
    'terms.privacyOrder': 'ביצוע והשלמת הזמנות',
    'terms.privacySupport': 'שירות לקוחות ותמיכה',
    'terms.privacyUpdates': 'שליחת עדכונים והזמנות (רק אם הסכמתם לכך)',
    'terms.privacyImprove': 'שיפור החוויה באתר',
    'terms.privacyNoShare': 'אנו לא נמכור, נשכיר או נשתף את המידע האישי שלכם עם צדדים שלישיים למטרות שיווקיות, אלא אם נדרש לעשות כן על פי חוק או אם קיבלנו את הסכמתכם המפורשת.',
    'terms.privacySecure': 'המידע נשמר במערכות מאובטחות ומוגנות.',
    'terms.privacyLink': 'לפרטים נוספים, עיינו במדיניות הפרטיות המלאה שלנו.',
    'terms.changes': 'שינויים בתקנון',
    'terms.changesText': 'אנו שומרים לעצמנו את הזכות לעדכן את התקנון בכל עת. שינויים ייכנסו לתוקף מייד עם פרסומם באתר. מומלץ לעיין בתקנון מעת לעת.',
    'terms.law': 'דין שולט',
    'terms.lawText': 'תקנון זה כפוף לחוקי מדינת ישראל. כל סכסוך הנובע משימוש באתר ייפתר בפני בתי המשפט המוסמכים בישראל.',
    'terms.contact': 'יצירת קשר',
    'terms.contactText': 'לשאלות או הבהרות בנוגע לתקנון זה, אנא צרו קשר עם שירות הלקוחות שלנו:',
    'terms.companyName': 'קלומית',
    'terms.address': 'כתובת: גאולה 45, תל אביב יפו 6330447',
    'terms.phone': 'וואטסאפ: 054-990-3139',
    'terms.fax': '',
    'terms.email': 'אימייל: klumitltd@gmail.com',
    
    // Privacy Page
    'privacy.title': 'מדיניות פרטיות',
    'privacy.introduction': 'הקדמה',
    'privacy.introductionText': 'קלומית מתחייבת להגן על הפרטיות שלכם. מדיניות פרטיות זו מסבירה כיצד אנו אוספים, משתמשים, מגנים ומשתפים את המידע האישי שלכם בעת שימוש באתר שלנו.',
    'privacy.lastUpdated': 'עדכון אחרון',
    'privacy.whatWeCollect': 'איזה מידע אנו אוספים',
    'privacy.whatWeCollectText': 'אנו אוספים את המידע הבא:',
    'privacy.personalInfo': 'מידע אישי: שם, כתובת אימייל, מספר טלפון, כתובת משלוח',
    'privacy.paymentInfo': 'מידע תשלום: פרטי תשלום מועברים דרך Grow-il המאובטחים',
    'privacy.technicalInfo': 'מידע טכני: כתובת IP, סוג דפדפן, מערכת הפעלה, דפים שביקרת בהם',
    'privacy.usageInfo': 'מידע שימוש: כיצד אתה משתמש באתר, מוצרים שאתה צופה בהם',
    'privacy.howWeUse': 'כיצד אנו משתמשים במידע',
    'privacy.howWeUseText': 'אנו משתמשים במידע האישי שלכם למטרות הבאות:',
    'privacy.useOrder': 'ביצוע והשלמת הזמנות',
    'privacy.useSupport': 'שירות לקוחות ותמיכה',
    'privacy.useUpdates': 'שליחת עדכונים והזמנות (רק אם הסכמתם לכך)',
    'privacy.useImprove': 'שיפור החוויה באתר ושירות הלקוחות',
    'privacy.useSecurity': 'מניעת הונאות ואבטחת האתר',
    'privacy.sharing': 'שיתוף מידע עם צדדים שלישיים',
    'privacy.sharingText': 'אנו לא נמכור, נשכיר או נשתף את המידע האישי שלכם עם צדדים שלישיים למטרות שיווקיות, אלא אם:',
    'privacy.sharingLegal': 'נדרש לעשות כן על פי חוק או צו בית משפט',
    'privacy.sharingConsent': 'קיבלנו את הסכמתכם המפורשת',
    'privacy.sharingServices': 'המידע נדרש לספק שירותים חיוניים (כמו חברות משלוחים או מערכות תשלום מאובטחות)',
    'privacy.sharingServicesText': 'אנו משתמשים בשירותים של Shopify לאחסון נתונים, Grow-il לתשלומים, ו-Supabase לאימות משתמשים. כל השירותים הללו עומדים בתקני אבטחה מחמירים.',
    'privacy.security': 'אבטחת מידע',
    'privacy.securityText': 'אנו נוקטים באמצעי אבטחה טכנולוגיים וארגוניים מתקדמים כדי להגן על המידע האישי שלכם מפני גישה לא מורשית, שימוש לרעה, שינוי או הרס. המידע נשמר במערכות מאובטחות ומוגנות, והגישה אליו מוגבלת לעובדים מורשים בלבד.',
    'privacy.rights': 'זכויותיכם',
    'privacy.rightsText': 'יש לכם זכויות הבאות ביחס למידע האישי שלכם:',
    'privacy.rightView': 'זכות לעיין במידע האישי שלכם',
    'privacy.rightCorrect': 'זכות לתקן מידע שגוי או לא מעודכן',
    'privacy.rightDelete': 'זכות למחוק את המידע האישי שלכם (בכפוף למגבלות חוקיות)',
    'privacy.rightObject': 'זכות להתנגד לעיבוד המידע האישי שלכם',
    'privacy.rightWithdraw': 'זכות לבטל הסכמה לשימוש במידע למטרות שיווקיות',
    'privacy.rightsContact': 'כדי לממש את זכויותיכם, אנא צרו קשר עם שירות הלקוחות שלנו.',
    'privacy.cookies': 'עוגיות (Cookies)',
    'privacy.cookiesText': 'האתר שלנו משתמש בעוגיות כדי לשפר את החוויה שלכם. עוגיות הן קבצים קטנים שנשמרים במחשב שלכם ומסייעים לנו לזכור את ההעדפות שלכם ולשפר את הביצועים של האתר. תוכלו להגדיר את הדפדפן שלכם לדחות עוגיות, אך זה עלול להשפיע על הפונקציונליות של האתר.',
    'privacy.changes': 'שינויים במדיניות הפרטיות',
    'privacy.changesText': 'אנו שומרים לעצמנו את הזכות לעדכן את מדיניות הפרטיות בכל עת. שינויים ייכנסו לתוקף מייד עם פרסומם באתר. מומלץ לעיין במדיניות הפרטיות מעת לעת כדי להישאר מעודכנים.',
    'privacy.contact': 'יצירת קשר',
    'privacy.contactText': 'לשאלות או בקשות בנוגע למדיניות הפרטיות או למימוש זכויותיכם, אנא צרו קשר עם שירות הלקוחות שלנו:',
    'privacy.companyName': 'קלומית',
    'privacy.address': 'כתובת: גאולה 45, תל אביב יפו 6330447',
    'privacy.phone': 'וואטסאפ: 054-990-3139',
    'privacy.fax': '',
    'privacy.email': 'אימייל: klumitltd@gmail.com',
    
    // Accessibility Page
    'accessibility.title': 'הצהרת נגישות',
    'accessibility.commitment': 'המחויבות שלנו לנגישות',
    'accessibility.commitmentText': 'קלומית בע"מ מחויבת להנגשת האתר לאנשים עם מוגבלויות, ופועלת להתאמתו לדרישות התקן הישראלי (ת"י 5568) ולהנחיות WCAG 2.1 ברמה AA.',
    'accessibility.actions': 'פעולות הנגשה שבוצעו',
    'accessibility.actionKeyboard': 'התאמה לניווט באמצעות מקלדת בלבד',
    'accessibility.actionScreenReader': 'תמיכה בקוראי מסך ותוכנות עזר',
    'accessibility.actionAlt': 'הוספת תיאורים חלופיים (alt) לתמונות',
    'accessibility.actionHeadings': 'מבנה כותרות היררכי ונכון',
    'accessibility.actionContrast': 'ניגודיות צבעים מתאימה',
    'accessibility.actionSkip': 'אפשרות לדילוג ישיר לתוכן העמוד הראשי',
    'accessibility.actionForms': 'סימון שדות טפסים בצורה ברורה',
    'accessibility.actionErrors': 'הודעות שגיאה נגישות',
    'accessibility.keyboard': 'ניווט באמצעות מקלדת',
    'accessibility.keyboardTab': 'Tab - מעבר לאלמנט הבא',
    'accessibility.keyboardShiftTab': 'Shift + Tab - מעבר לאלמנט הקודם',
    'accessibility.keyboardEnter': 'Enter - הפעלת קישור או כפתור',
    'accessibility.keyboardEscape': 'Escape - סגירת חלונות קופצים',
    'accessibility.browsers': 'דפדפנים נתמכים',
    'accessibility.browsersText': 'האתר מותאם לגלישה בדפדפנים Chrome, Firefox, Safari ו-Edge בגרסאותיהם העדכניות.',
    'accessibility.contact': 'יצירת קשר בנושא נגישות',
    'accessibility.contactText': 'במידה ונתקלתם בבעיית נגישות או שיש לכם הצעות לשיפור, נשמח לשמוע מכם:',
    'accessibility.contactEmail': 'אימייל:',
    'accessibility.contactPhone': 'טלפון:',
    'accessibility.update': 'עדכון אחרון',
    'accessibility.updateText': 'הצהרת נגישות זו עודכנה לאחרונה בתאריך: ינואר 2026',
    
    // Product Details
    'products.technicalSpecs': 'מפרט טכני',
    'products.designDetails': 'עיצוב ופרטים',
    'products.closureFit': 'סגירה והתאמה',
    'products.qualityFinish': 'איכות וגימור',
    'products.dimensions': 'מידות',
    'products.dimLength': 'אורך',
    'products.dimWidth': 'רוחב',
    'products.dimHeight': 'גובה',
    
    // Membership
    'membership.topBar': 'הצטרפי וקבלי 10% הנחה בקנייה הראשונה',
    'membership.discount': '10%',
    'membership.firstPurchase': 'בקנייה הראשונה',

    // Promotion pop-up
    'promo.title': '20% הנחה',
    'promo.withCode': 'עם קוד הקופון',
    'promo.copy': 'העתקה',
    'promo.copied': 'הועתק',
    'promo.terms': 'בתוקף עד 3.12 · מזינים את הקוד בקופה',
    'promo.continue': 'להמשך קנייה',
    'promo.close': 'סגירת החלון',
    
    // Accessibility Links
    'skipToMain': 'דלג לתוכן הראשי',
    
    // Footer
    'footer.brand': 'KLUMIT',
    'footer.brandDesc': 'יבואן בלעדי של תיקים יוקרתיים היישר מאיטליה',
    'footer.site': 'האתר',
    'footer.shop': 'קנייה',
    'footer.home': 'בית',
    'footer.products': 'מוצרים',
    'footer.cart': 'עגלת קניות',
    'footer.myAccount': 'החשבון שלי',
    'footer.contact': 'יצירת קשר',
    'footer.about': 'אודות',
    'footer.shipping': 'משלוחים',
    'footer.returns': 'החזרות',
    'footer.faq': 'שאלות נפוצות',
    'footer.terms': 'תקנון',
    'footer.privacy': 'מדיניות פרטיות',
    'footer.accessibility': 'הצהרת נגישות',
    'footer.magazine': 'המגזין',
    'footer.viewersNow': 'צופים כעת',
    'footer.viewersOnSite': 'צופים באתר',
    'footer.copyright': 'כל הזכויות שמורות',
    'footer.address': 'כתובת:',
    'footer.addressDetails': 'גאולה 45, תל אביב יפו 6330447',
    'footer.hours': 'שעות פתיחה:',
    'footer.hoursDetails': 'א׳-ה׳: 10:00-17:00',
    'footer.fax': 'פקס:',
    'footer.phone': 'טלפון:',
    'footer.whatsapp': 'וואטסאפ:',
    'footer.email': 'מייל:',
    'footer.pciSecure': 'הקניה באתר מאובטחת בתקן PCI',
    'footer.accessibilityButton': 'נגישות',
    'footer.kClubTitle': 'THE K CLUB',
    'footer.kClubTagline': 'הצטרפי וקבלי 10% הנחה בקנייה הראשונה',
    'footer.firstName': 'שם פרטי *',
    'footer.lastName': 'שם משפחה *',
    'footer.phoneField': 'טלפון נייד *',
    'footer.emailField': 'דואר אלקטרוני *',
    'footer.consent': 'אני מאשרת קבלת תוכן פרסומי',
    'footer.join': 'גם אני רוצה להצטרף!',
    'footer.joinSuccess': 'תודה! הצטרפת ל-The K Club',
    'footer.joinError': 'משהו השתבש, נסי שוב',
    'footer.errorFirstName': 'נא למלא שם פרטי',
    'footer.errorLastName': 'נא למלא שם משפחה',
    'footer.errorEmail': 'נא למלא כתובת מייל',
    'footer.errorEmailInvalid': 'כתובת המייל לא תקינה',
    'footer.errorPhone': 'נא למלא מספר טלפון',
    'footer.errorPhoneInvalid': 'מספר הטלפון לא תקין',
  },
  
  en: {
    // Header
    'header.home': 'Home',
    'header.bags': 'Bags',
    'header.belts': 'Belts',
    'header.wallets': 'Wallets',
    'header.springSummer2026': 'Spring Summer 2026',
    'header.products': 'Products',
    'header.about': 'About',
    'header.contact': 'Contact',
    'header.talkToUs': 'Talk to us!',
    'header.cart': 'Shopping Cart',
    'header.magazine': 'Magazine',
    'header.shopAll': 'All products',
    'header.allBags': 'All Bags',
    'header.brands': 'Brands',
    'header.new': 'New',
    'header.menu': 'Menu',
    'header.brand': 'KLUMIT',
    'header.sale': 'Sale',
    'header.search': 'Search',
    'header.searchPlaceholder': 'Search bags, wallets, brands...',

    // Home (Biasia-style)
    'home.announcement': 'Free shipping on orders over ₪500 · Personal service · Renato Angi genuine leather',
    'home.marquee1': 'New arrivals',
    'home.marquee2': 'Renato Angi · Carlino Group',
    'home.marquee3': 'Spring / Summer 2026',
    'home.marquee4': 'Exclusive import from Italy',
    'home.heroEyebrow': 'Winter 2026',
    'home.heroTitle': 'New Collection',
    'home.heroTitleItalic': '',
    'home.heroDescription': 'Bags, belts and wallets in Italian leather — timeless design you can feel.',
    'home.heroCta': 'Shop Now',
    'home.heroCtaSupport': 'Customer service',
    'home.heroCtaStore': 'Store directions',
    'home.heroSupportMessage': 'Hi, I came from the Klumit website and would like some help',
    'home.categoryEyebrow': 'Shop by category',
    'home.categoryTitle': 'Crafted for',
    'home.categoryTitleEm': 'you',
    'home.categoryShop': 'Shop now',
    'home.editorialEyebrow': 'Heritage',
    'home.editorialSince': 'Since',
    'home.editorialTagline': 'The same commitment to quality.',
    'home.editorialYearsLabel': 'years importing from Italy',
    'home.editorialExclusiveLabel': 'Exclusive in Israel',
    'home.editorialImageCaption': 'Atarim Square, Tel Aviv',
    'home.editorialArchive': 'From the archive',
    'home.editorialBody': 'Klumit is the exclusive importer of Italy’s leading brands. Every piece is chosen with care, so your bag stays with you for years.',
    'home.editorialCta': 'About Klumit',
    'home.editorialCtaBlog': 'Read the magazine',
    'home.editorialImageAlt': 'Historic black-and-white photograph of Atarim Square, Tel Aviv',
    'home.productsEyebrow': 'Featured collection',
    'home.productsTitle': 'New Arrivals',
    'home.productsTitleEm': '',
    'home.brandLeatherEyebrow': 'Genuine leather',
    'home.brandLeatherTitle': 'Renato Angi',
    'home.brandLeatherBody': 'Genuine Italian leather collection — exclusive importer in Israel.',
    'home.brandLeatherCta': 'Shop collection',
    'home.brandOtherEyebrow': 'Other brands',
    'home.brandOtherTitle': 'Mario Valentino & more',
    'home.brandOtherBody': 'Material is listed on every product page — genuine or faux leather.',
    'home.brandOtherCta': 'Browse',
    'home.newsletterEyebrow': 'Klumit world',
    'home.newsletterTitle': 'Stay in',
    'home.newsletterTitleEm': 'touch',
    'home.newsletterPlaceholder': 'Your email',
    'home.newsletterSubmit': 'Subscribe',
    'home.newsletterSuccess': 'Thank you — we’ll be in touch.',
    'home.newsletterError': 'Something went wrong. Please try again.',

    // Hero
    'hero.title': '2026 Collection',
    'hero.description': 'Luxury bags made from Italian leather. New designs from RENATO ANGI and CARLINO GROUP',
    'hero.cta': 'Our Story',
    'hero.newTag': 'New Arrival',
    
    // Value Props
    'value.customerService': 'Customer Service',
    'value.customerServiceDetail': '054-990-3139 (WhatsApp)',
    'value.freeShipping': 'Free Shipping',
    'value.freeShippingDetail': 'On orders over ₪500',
    'value.physicalStore': 'Physical Store',
    'value.physicalStoreDetail': 'Geula 45, Tel Aviv',
    'value.italianLeather': 'Renato Angi',
    'value.italianLeatherDetail': 'Genuine leather · since 1983',
    'value.securePayment': 'Secure Payment',
    'value.securePaymentDetail': '100% Privacy Protection',
    
    // Products
    'products.filter': 'Filter',
    'products.sort': 'Sort',
    'products.clear': 'Clear',
    'products.newest': 'Newest',
    'products.priceLowHigh': 'Price: Low to High',
    'products.priceHighLow': 'Price: High to Low',
    'products.newTag': 'New',
    'products.noProducts': 'No products found',
    'products.viewAll': 'View All Collection',
    'products.shopWallets': 'SHOP WALLETS',
    'products.shopBelts': 'SHOP BELTS',
    'products.shopBags': 'SHOP BAGS',
    'products.shopSpringSummer2026': 'FALL WINTER 26/27',
    'products.productCount': 'products',
    'products.categoryIntroBags': 'Luxury bags from Italy — Renato Angi in genuine leather; other brands as listed on each product.',
    'products.categoryIntroBelts': 'Classic Italian belts — the perfect finishing touch.',
    'products.categoryIntroWallets': 'Compact leather wallets — full specs and dimensions on every page.',
    'products.categoryIntroSs26': 'The new fall–winter collection — just arrived from Italy.',
    'products.categoryIntroSale': 'Sale and discounts on selected bags and accessories.',
    'products.categoryIntroAll': 'The full collection — bags, belts and wallets from Italy.',
    'products.addToCart': 'Add to Cart',
    'products.outOfStock': 'Out of Stock',
    'products.addedToCart': 'Added to Cart',
    'products.stockWarning': 'Only',
    'products.stockLeft': 'left in stock',
    'products.description': 'Description',
    'products.related': 'Related Products',
    'products.shareViaWhatsApp': 'Share via WhatsApp',
    'products.purchaseTrustLine': 'Free shipping over ₪500 · Secure checkout',
    'products.trustLeather': 'Italian leather',
    'products.trustShipping': 'Free shipping over ₪500',
    'products.trustReturns': 'Exchange within 14 days',
    'products.trustPayment': 'Secure payment',
    'products.youSave': 'You save',
    'products.whatsappContactCta': 'WhatsApp consult',
    'products.inYourCart': 'In your cart',
    'products.materialLeather': 'Genuine leather',
    'products.materialFaux': 'Faux leather',
    'products.color': 'Color',
    'products.size': 'Size',
    'products.notifyWhenBack': 'Notify me when back',
    'products.units': 'units',
    'products.zoomIn': 'Zoom In',
    'products.zoomOut': 'Zoom Out',
    'products.close': 'Close',
    'products.previousImage': 'Previous Image',
    'products.nextImage': 'Next Image',
    'products.zoomInstructions': 'Press + or - to zoom',
    'products.wheelZoom': 'Mouse wheel to zoom',
    'products.dragMove': 'Drag to move image',
    'products.galleryScrollHint': 'Scroll down for more images',
    'products.gallerySwipeHint': 'Swipe sideways for more images',
    'products.noProductsInCategory': 'No products found in this category',
    'products.resetFilters': 'Reset Filters',
    'products.addToCartShort': 'Add to Cart',
    'products.soldOut': 'Sold out',
    'products.sale': 'SALE',
    'products.quickView': 'Quick View',
    'products.addingToCart': 'Adding to Cart',
    'products.includingVAT': 'Including VAT',
    'products.inStock': 'In Stock',
    'products.shippingAndReturns': 'Shipping & Returns',
    'products.freeShippingOver': 'Free shipping over ₪500 · Returns 14 days · Sale items: 48 hours',
    'products.shipping': 'Shipping',
    'products.returns': 'Returns',
    'products.recommended': 'Recommended',
    'products.complementaryCollection': 'Complementary Collection',
    'products.allProducts': 'All Products',
    
    // About Page
    'about.ourStory': 'Our Story',
    'about.ourHeritage': 'Our Heritage',
    'about.heritageText1': 'The story of Klumit, owned by Moshe Hayat, begins over 40 years ago. Having grown from the Israeli fashion world, Moshe recognized the need to connect the local audience with the highest international standard – traditional Italian leather craftsmanship.',
    'about.heritageText2': 'Over decades of activity, Klumit has become one of the oldest and most respected companies in Israel in the field of fashion accessories import. We specialize in importing bags and wallets from leading Italian brands, believing that every bag is not just an accessory, but an expression of heritage, quality, and personal style.',
    'about.heritageText3': 'Our collections reflect the ancient Italian tradition, combined with contemporary and functional design. Every item we import undergoes careful selection to ensure uncompromising quality.',
    'about.image1Alt': 'Moshe Hayat and Lelo Corilano',
    'about.image1Caption': 'Moshe Hayat and Lelo Corilano, President of Carlino Group',
    'about.image2Alt': 'Moshe Hayat',
    'about.image2Caption': 'Moshe Hayat with Filippo Angi, son of Renato Angi and acting manager of the company',
    'about.image3Alt': 'Moshe Hayat with the owner of Renato Angi',
    'about.image3Caption': 'Moshe Hayat with Renato Angi, owner of Renato Angi',
    'about.exclusiveText': 'As exclusive importers in Israel of RENATO ANGI and CARLINO GROUP brands, we bring you the finest Italian craftsmanship – luxury bags that come directly from Italy. Each item combines elegant and classic design, premium Italian leather, and uncompromising quality.',
    'about.collectionsText': 'Our collections reflect the ancient Italian tradition, combined with contemporary and functional design. Every item we import undergoes careful selection to ensure uncompromising quality.',
    'about.ourFamily': 'Our Family, Your Bag',
    'about.whatMakesUsUnique': 'What Makes Us Unique',
    'about.whatMakesUsUniqueTitle': 'What Makes Us Unique',
    'about.brandSelection': 'Brand Selection',
    'about.brandSelectionText': 'Exclusive representation of leading Italian fashion houses such as RENATO ANGI and CARLINO GROUP.',
    'about.fashionAlignment': 'Fashion Alignment',
    'about.fashionAlignmentText': 'Constant updating of collections according to international trends, while maintaining timeless classic design.',
    'about.serviceStandard': 'Service Standard',
    'about.serviceStandardText': 'Extensive distribution to boutique and luxury stores, based on professionalism and uncompromising reliability.',
    'about.ourCommitment': 'Our Commitment',
    'about.ourCommitmentTitle': 'Our Commitment',
    'about.commitmentText': 'We are committed to providing you with an exceptional shopping experience and a bag that will accompany you for many years. Every bag we import is an expression of our love for leather craftsmanship and the glorious Italian tradition.',
    
    // Shipping Page
    'shipping.title': 'Shipping',
    'shipping.deliveryTimes': 'Delivery Times',
    'shipping.deliveryTimesText': 'Next-day home delivery: orders confirmed today arrive on the next business day.',
    'shipping.costs': 'Shipping Costs',
    'shipping.freeShippingOver': 'Free shipping for orders over ₪500',
    'shipping.homeDelivery': 'Home Delivery:',
    'shipping.pickup': 'Store pickup at Geula 45, Tel Aviv (Sun–Thu 10:00–17:00), paid online:',
    'shipping.pickupPrice': 'Free',
    'shipping.tracking': 'Track Your Shipment',
    'shipping.trackingText': 'After placing your order, you will receive an email with a tracking number. You can track the shipment status via the link in the email or in your personal area.',
    'shipping.moreQuestions': 'More Questions',
    'shipping.moreQuestionsText': 'For shipping questions, contact us on WhatsApp:',
    
    // Returns Page
    'returns.title': 'Returns & Exchanges Policy',
    'returns.intro': 'We want you to be happy with your purchase. If you still need to exchange or return an item, here is the policy in plain language, in line with Israeli consumer protection law:',
    'returns.conditions': 'Basic conditions for exchange or return',
    'returns.conditionsText': 'An exchange or return request is reviewed when the product meets the following:',
    'returns.conditionNew': 'The product is unused, undamaged, and in its original packaging.',
    'returns.conditionTag': 'The original tag is still attached.',
    'returns.conditionInspection': 'Quality check: every returned item is inspected. Items with perfume or cigarette smell, makeup marks, or missing original packaging (including plastic protectors on clasps if they were present) cannot be accepted and will be sent back at your shipping cost.',
    'returns.cancellation': 'Cash refund (transaction cancellation)',
    'returns.cancellationText': 'You can cancel for a cash refund within 14 days of receiving the product. Please note the legally allowed deductions:',
    'returns.cancellationFee': 'Cancellation fee: 5% of the product price or ₪100 — whichever is lower (by law).',
    'returns.cancellationProcessing': 'Card processing fee: if you paid by credit card, the actual processing fee charged for the transaction may also be deducted (up to 2.5%).',
    'returns.cancellationShipping': 'Shipping: original shipping fees (if paid) are not refunded. Return shipping to us is at your expense.',
    'returns.exchange': 'Exchange or store credit (recommended)',
    'returns.exchangeText': 'To avoid cancellation and processing fees, you can exchange the item or receive store credit for the full product value.',
    'returns.exchangeTime': 'Exchange or credit: within 14 days of receiving a full-price item.',
    'returns.exchangeSale': 'Sale / Outlet items: exchange or credit only within 48 hours of receipt.',
    'returns.process': 'How to return or exchange',
    'returns.processNote': 'Important: every return or exchange must be coordinated with customer service first.',
    'returns.processWhatsApp': 'Open a request on WhatsApp: 054-990-3139 — we will approve and guide you.',
    'returns.processOptions': 'After approval you can:',
    'returns.processPhysical': 'Visit the showroom at Geula 45, Tel Aviv — by appointment.',
    'returns.processCourier': 'Arrange a courier pickup for ₪29.90 (deducted from the credit/refund).',
    'returns.notes': 'Additional notes',
    'returns.noteMinPrice': 'No cash refund for products under ₪50.',
    'returns.noteAccessories': 'Accessories removed from packaging are not returnable.',
    'returns.noteWarranty': 'No warranty for loss of stones, studs, or decorative clasps after use.',
    
    // Terms Page
    'terms.title': 'Terms & Conditions',
    'terms.introduction': 'Introduction',
    'terms.introductionText': 'Welcome to the Klumit website. Use of this website is subject to the terms set forth below. Use of the website constitutes full agreement to these terms.',
    'terms.websiteUse': 'Website Use',
    'terms.websiteUseText': 'You agree to use the website for lawful purposes only and not to:',
    'terms.websiteUseCopyright': 'Violate copyright or other intellectual property rights',
    'terms.websiteUseIllegal': 'Upload or distribute harmful, offensive, or illegal content',
    'terms.websiteUseUnauthorized': 'Attempt to access protected areas of the website without authorization',
    'terms.orders': 'Orders & Payments',
    'terms.ordersText': 'All orders on the website are subject to our approval. We reserve the right to cancel an order at any time, including in cases of:',
    'terms.ordersUnavailable': 'Product unavailability',
    'terms.ordersPriceError': 'Product price error',
    'terms.ordersTechnical': 'Technical or security issues',
    'terms.prices': 'Prices',
    'terms.pricesText': 'All prices on the website are stated in Israeli Shekels (₪) and include VAT, unless otherwise stated. We reserve the right to change prices at any time without prior notice.',
    'terms.copyright': 'Copyright',
    'terms.copyrightText': 'All content on the website, including texts, images, logos, and design, is protected by copyright and intellectual property. It is prohibited to copy, reproduce, or use content without explicit written permission.',
    'terms.delivery': 'Product/Service Delivery Policy',
    'terms.deliveryText': 'Products will be shipped to the customer via a recognized courier company. Maximum delivery time from purchase to product arrival at destination is up to 14 business days.',
    'terms.deliveryFree': 'Free shipping is offered for orders over ₪500. Below that, home delivery costs ₪19. Delivery is next-day: it arrives on the business day after the order is confirmed.',
    'terms.deliveryHome': 'Home Delivery',
    'terms.deliveryTracking': 'After placing your order, you will receive an email with a tracking number to track shipment status.',
    'terms.deliveryLink': 'For more details, see the shipping page.',
    'terms.ageLimit': 'Age Limit',
    'terms.ageLimitText': 'Credit purchases on this website are only permitted for those aged 18 and over. When making a purchase, you confirm that you are 18 years of age or older and that you have the legal right to make the purchase. We reserve the right to cancel orders if it turns out that the purchaser does not meet the age requirements.',
    'terms.liability': 'Business Liability',
    'terms.liabilityText': 'We do our best to present accurate information about products. However, we are not responsible for errors or inaccuracies in the information displayed on the website.',
    'terms.liabilityDisclaimer': 'The company and/or anyone on its behalf will not be liable for any direct and/or indirect damage caused as a result of using the service and/or using a product purchased on the website, including but not limited to:',
    'terms.liabilityMisuse': 'Damages resulting from improper use of the product',
    'terms.liabilityDataLoss': 'Damages resulting from loss of information or data',
    'terms.liabilityTechnical': 'Damages resulting from technical problems or malfunctions on the website',
    'terms.liabilityDelivery': 'Damages resulting from delivery delays or loss of shipment',
    'terms.liabilityWarranty': 'Product liability is limited to the warranty period specified by the manufacturer only.',
    'terms.cancellation': 'Transaction Cancellation Terms',
    'terms.cancellationText': 'Transaction cancellation will be carried out according to the Consumer Protection Law, 1981. A transaction can be cancelled within 14 days of receiving the product or making the purchase, whichever is later.',
    'terms.cancellationProcess': 'To cancel a transaction, a written notice (by email or mail) must be sent to the company. The product must be in its original condition, unused, with all original tags and packaging.',
    'terms.cancellationRefund': 'After transaction cancellation, the company will refund the customer the payment amount within 14 days of receiving the product back or receiving the cancellation notice, whichever is later.',
    'terms.cancellationShipping': 'Shipping costs will not be refunded to the customer, unless the transaction was cancelled for a company-related reason.',
    'terms.cancellationLink': 'For more details, see the returns page.',
    'terms.privacy': 'Privacy Policy',
    'terms.privacyText': 'Protecting your privacy is important to us. All information you provide to us is stored securely and used only for the following purposes:',
    'terms.privacyOrder': 'Processing and completing orders',
    'terms.privacySupport': 'Customer service and support',
    'terms.privacyUpdates': 'Sending updates and promotions (only if you have consented)',
    'terms.privacyImprove': 'Improving website experience',
    'terms.privacyNoShare': 'We will not sell, rent, or share your personal information with third parties for marketing purposes, unless required by law or if we have received your explicit consent.',
    'terms.privacySecure': 'Information is stored in secure and protected systems.',
    'terms.privacyLink': 'For more details, see our full privacy policy.',
    'terms.changes': 'Changes to Terms',
    'terms.changesText': 'We reserve the right to update the terms at any time. Changes will take effect immediately upon publication on the website. We recommend reviewing the terms periodically.',
    'terms.law': 'Governing Law',
    'terms.lawText': 'These terms are subject to the laws of the State of Israel. Any dispute arising from use of the website will be resolved in the competent courts of Israel.',
    'terms.contact': 'Contact',
    'terms.contactText': 'For questions or clarifications regarding these terms, please contact our customer service:',
    'terms.companyName': 'Klumit',
    'terms.address': 'Address: Geula 45, Tel Aviv Yafo 6330447',
    'terms.phone': 'WhatsApp: 054-990-3139',
    'terms.fax': '',
    'terms.email': 'Email: klumitltd@gmail.com',
    
    // Privacy Page
    'privacy.title': 'Privacy Policy',
    'privacy.introduction': 'Introduction',
    'privacy.introductionText': 'Klumit is committed to protecting your privacy. This privacy policy explains how we collect, use, protect, and share your personal information when using our website.',
    'privacy.lastUpdated': 'Last Updated',
    'privacy.whatWeCollect': 'What Information We Collect',
    'privacy.whatWeCollectText': 'We collect the following information:',
    'privacy.personalInfo': 'Personal information: name, email address, phone number, shipping address',
    'privacy.paymentInfo': 'Payment information: payment details are processed through secure Grow-il',
    'privacy.technicalInfo': 'Technical information: IP address, browser type, operating system, pages visited',
    'privacy.usageInfo': 'Usage information: how you use the website, products you view',
    'privacy.howWeUse': 'How We Use Information',
    'privacy.howWeUseText': 'We use your personal information for the following purposes:',
    'privacy.useOrder': 'Processing and completing orders',
    'privacy.useSupport': 'Customer service and support',
    'privacy.useUpdates': 'Sending updates and promotions (only if you have consented)',
    'privacy.useImprove': 'Improving website experience and customer service',
    'privacy.useSecurity': 'Preventing fraud and securing the website',
    'privacy.sharing': 'Sharing Information with Third Parties',
    'privacy.sharingText': 'We will not sell, rent, or share your personal information with third parties for marketing purposes, unless:',
    'privacy.sharingLegal': 'Required by law or court order',
    'privacy.sharingConsent': 'We have received your explicit consent',
    'privacy.sharingServices': 'The information is required to provide essential services (such as shipping companies or secure payment systems)',
    'privacy.sharingServicesText': 'We use Shopify for data storage, Grow-il for payments, and Supabase for user authentication. All these services meet strict security standards.',
    'privacy.security': 'Information Security',
    'privacy.securityText': 'We employ advanced technological and organizational security measures to protect your personal information from unauthorized access, misuse, alteration, or destruction. Information is stored in secure and protected systems, and access is limited to authorized employees only.',
    'privacy.rights': 'Your Rights',
    'privacy.rightsText': 'You have the following rights regarding your personal information:',
    'privacy.rightView': 'Right to view your personal information',
    'privacy.rightCorrect': 'Right to correct inaccurate or outdated information',
    'privacy.rightDelete': 'Right to delete your personal information (subject to legal limitations)',
    'privacy.rightObject': 'Right to object to processing of your personal information',
    'privacy.rightWithdraw': 'Right to withdraw consent for use of information for marketing purposes',
    'privacy.rightsContact': 'To exercise your rights, please contact our customer service.',
    'privacy.cookies': 'Cookies',
    'privacy.cookiesText': 'Our website uses cookies to enhance your experience. Cookies are small files stored on your computer that help us remember your preferences and improve website performance. You can configure your browser to reject cookies, but this may affect website functionality.',
    'privacy.changes': 'Changes to Privacy Policy',
    'privacy.changesText': 'We reserve the right to update the privacy policy at any time. Changes will take effect immediately upon publication on the website. We recommend reviewing the privacy policy periodically to stay updated.',
    'privacy.contact': 'Contact',
    'privacy.contactText': 'For questions or requests regarding the privacy policy or exercising your rights, please contact our customer service:',
    'privacy.companyName': 'Klumit',
    'privacy.address': 'Address: Geula 45, Tel Aviv Yafo 6330447',
    'privacy.phone': 'WhatsApp: 054-990-3139',
    'privacy.fax': '',
    'privacy.email': 'Email: klumitltd@gmail.com',
    
    // Accessibility Page
    'accessibility.title': 'Accessibility Statement',
    'accessibility.commitment': 'Our Commitment to Accessibility',
    'accessibility.commitmentText': 'Klumit Ltd. is committed to making the website accessible to people with disabilities and works to adapt it to the requirements of the Israeli standard (SI 5568) and WCAG 2.1 guidelines at level AA.',
    'accessibility.actions': 'Accessibility Actions Taken',
    'accessibility.actionKeyboard': 'Adaptation for keyboard-only navigation',
    'accessibility.actionScreenReader': 'Support for screen readers and assistive software',
    'accessibility.actionAlt': 'Adding alternative descriptions (alt) to images',
    'accessibility.actionHeadings': 'Proper hierarchical heading structure',
    'accessibility.actionContrast': 'Appropriate color contrast',
    'accessibility.actionSkip': 'Option to skip directly to main page content',
    'accessibility.actionForms': 'Clear form field labeling',
    'accessibility.actionErrors': 'Accessible error messages',
    'accessibility.keyboard': 'Keyboard Navigation',
    'accessibility.keyboardTab': 'Tab - Move to next element',
    'accessibility.keyboardShiftTab': 'Shift + Tab - Move to previous element',
    'accessibility.keyboardEnter': 'Enter - Activate link or button',
    'accessibility.keyboardEscape': 'Escape - Close pop-up windows',
    'accessibility.browsers': 'Supported Browsers',
    'accessibility.browsersText': 'The website is adapted for browsing on Chrome, Firefox, Safari, and Edge browsers in their latest versions.',
    'accessibility.contact': 'Accessibility Contact',
    'accessibility.contactText': 'If you encounter an accessibility issue or have suggestions for improvement, we would be happy to hear from you:',
    'accessibility.contactEmail': 'Email:',
    'accessibility.contactPhone': 'Phone:',
    'accessibility.update': 'Last Update',
    'accessibility.updateText': 'This accessibility statement was last updated on: January 2026',
    
    // Product Details
    'products.technicalSpecs': 'Technical Specifications',
    'products.designDetails': 'Design & Details',
    'products.closureFit': 'Closure & Fit',
    'products.qualityFinish': 'Quality & Finish',
    'products.dimensions': 'Dimensions',
    'products.dimLength': 'Length',
    'products.dimWidth': 'Width',
    'products.dimHeight': 'Height',
    
    // Membership
    'membership.topBar': 'Join and get 10% off your first purchase',
    'membership.discount': '10%',
    'membership.firstPurchase': 'on your first purchase',

    // Promotion pop-up
    'promo.title': '20% off',
    'promo.withCode': 'with the coupon code',
    'promo.copy': 'Copy',
    'promo.copied': 'Copied',
    'promo.terms': 'Valid through 3 December · Enter the code at checkout',
    'promo.continue': 'Continue shopping',
    'promo.close': 'Close',
    
    // Accessibility Links
    'skipToMain': 'Skip to main content',
    
    // Footer
    'footer.brand': 'KLUMIT',
    'footer.brandDesc': 'Exclusive importer of luxury bags from Italy',
    'footer.site': 'SITE',
    'footer.shop': 'SHOP',
    'footer.home': 'Home',
    'footer.products': 'Products',
    'footer.cart': 'Shopping Cart',
    'footer.myAccount': 'My Account',
    'footer.contact': 'CONTACT',
    'footer.about': 'About',
    'footer.shipping': 'Shipping',
    'footer.returns': 'Returns',
    'footer.faq': 'FAQ',
    'footer.terms': 'Terms',
    'footer.privacy': 'Privacy Policy',
    'footer.accessibility': 'Accessibility Statement',
    'footer.magazine': 'Magazine',
    'footer.viewersNow': 'viewers now',
    'footer.viewersOnSite': 'viewing now',
    'footer.copyright': 'All rights reserved',
    'footer.address': 'Address:',
    'footer.addressDetails': '45 Geula St, Tel Aviv 6330447',
    'footer.hours': 'Opening Hours:',
    'footer.hoursDetails': 'Sun-Thu: 10:00-17:00',
    'footer.fax': 'Fax:',
    'footer.phone': 'Phone:',
    'footer.whatsapp': 'WhatsApp:',
    'footer.email': 'Email:',
    'footer.pciSecure': 'Shopping on this site is secured with PCI standard',
    'footer.accessibilityButton': 'Accessibility',
    'footer.kClubTitle': 'THE K CLUB',
    'footer.kClubTagline': 'Join and get 10% off your first purchase',
    'footer.firstName': 'First name *',
    'footer.lastName': 'Last name *',
    'footer.phoneField': 'Mobile phone *',
    'footer.emailField': 'Email *',
    'footer.consent': 'I agree to receive promotional content',
    'footer.join': 'I want to join!',
    'footer.joinSuccess': 'Thank you! You joined The K Club',
    'footer.joinError': 'Something went wrong, please try again',
    'footer.errorFirstName': 'Please enter your first name',
    'footer.errorLastName': 'Please enter your last name',
    'footer.errorEmail': 'Please enter your email',
    'footer.errorEmailInvalid': 'This email address isn’t valid',
    'footer.errorPhone': 'Please enter your phone number',
    'footer.errorPhoneInvalid': 'This phone number isn’t valid',
  },
  
  ru: {
    // Header
    'header.home': 'Главная',
    'header.bags': 'Сумки',
    'header.belts': 'Ремни',
    'header.wallets': 'Кошельки',
    'header.springSummer2026': 'Весна-лето 2026',
    'header.products': 'Товары',
    'header.about': 'О нас',
    'header.contact': 'Контакты',
    'header.talkToUs': 'Напишите нам!',
    'header.cart': 'Корзина',
    'header.magazine': 'Журнал',
    'header.shopAll': 'Все товары',
    'header.allBags': 'Все сумки',
    'header.brands': 'Бренды',
    'header.new': 'Новинки',
    'header.menu': 'Меню',
    'header.brand': 'KLUMIT',
    'header.sale': 'Распродажа',
    'header.search': 'Поиск',
    'header.searchPlaceholder': 'Поиск сумок, кошельков, брендов...',

    // Home (Biasia-style)
    'home.announcement': 'Бесплатная доставка от ₪500 · Персональный сервис · Renato Angi — натуральная кожа',
    'home.marquee1': 'Новинки',
    'home.marquee2': 'Renato Angi · Carlino Group',
    'home.marquee3': 'Весна / лето 2026',
    'home.marquee4': 'Эксклюзивный импорт из Италии',
    'home.heroEyebrow': 'Зима 2026',
    'home.heroTitle': 'New Collection',
    'home.heroTitleItalic': '',
    'home.heroDescription': 'Сумки, ремни и кошельки из итальянской кожи — вечный дизайн и ощутимое качество.',
    'home.heroCta': 'Shop Now',
    'home.heroCtaSupport': 'Служба поддержки',
    'home.heroCtaStore': 'Маршрут до магазина',
    'home.heroSupportMessage': 'Здравствуйте, пишу с сайта Klumit, нужна помощь',
    'home.categoryEyebrow': 'Категории',
    'home.categoryTitle': 'Создано',
    'home.categoryTitleEm': 'для вас',
    'home.categoryShop': 'Смотреть',
    'home.editorialEyebrow': 'Наследие',
    'home.editorialSince': 'С',
    'home.editorialTagline': 'Та же приверженность качеству.',
    'home.editorialYearsLabel': 'лет импорта из Италии',
    'home.editorialExclusiveLabel': 'Эксклюзивно в Израиле',
    'home.editorialImageCaption': 'Площадь Дизенгоф, Тель-Авив',
    'home.editorialArchive': 'Из архива',
    'home.editorialBody': 'Klumit — эксклюзивный импортер ведущих итальянских брендов. Каждая вещь отобрана с заботой.',
    'home.editorialCta': 'О Klumit',
    'home.editorialCtaBlog': 'Журнал',
    'home.editorialImageAlt': 'Исторический снимок площади Дизенгоф, Тель-Авив',
    'home.productsEyebrow': 'Featured collection',
    'home.productsTitle': 'New Arrivals',
    'home.productsTitleEm': '',
    'home.brandLeatherEyebrow': 'Натуральная кожа',
    'home.brandLeatherTitle': 'Renato Angi',
    'home.brandLeatherBody': 'Коллекция из натуральной итальянской кожи — эксклюзивный импортер в Израиле.',
    'home.brandLeatherCta': 'К коллекции',
    'home.brandOtherEyebrow': 'Другие бренды',
    'home.brandOtherTitle': 'Mario Valentino и другие',
    'home.brandOtherBody': 'Материал указан на каждой странице товара — натуральная или искусственная кожа.',
    'home.brandOtherCta': 'Смотреть',
    'home.newsletterEyebrow': 'Мир Klumit',
    'home.newsletterTitle': 'Будьте',
    'home.newsletterTitleEm': 'на связи',
    'home.newsletterPlaceholder': 'Электронная почта',
    'home.newsletterSubmit': 'Подписаться',
    'home.newsletterSuccess': 'Спасибо! Мы скоро свяжемся.',
    'home.newsletterError': 'Ошибка. Попробуйте снова.',

    // Hero
    'hero.title': 'Коллекция 2026',
    'hero.description': 'Роскошные сумки из итальянской кожи. Новые дизайны от RENATO ANGI и CARLINO GROUP',
    'hero.cta': 'Наша история',
    'hero.newTag': 'Новое поступление',
    
    // Value Props
    'value.customerService': 'Служба поддержки',
    'value.customerServiceDetail': '054-990-3139 (WhatsApp)',
    'value.freeShipping': 'Бесплатная доставка',
    'value.freeShippingDetail': 'При заказе от ₪500',
    'value.physicalStore': 'Физический магазин',
    'value.physicalStoreDetail': 'Геула 45, Тель-Авив',
    'value.italianLeather': 'Renato Angi',
    'value.italianLeatherDetail': 'Натуральная кожа · с 1983',
    'value.securePayment': 'Безопасная оплата',
    'value.securePaymentDetail': '100% защита данных',
    
    // Products
    'products.filter': 'Фильтр',
    'products.sort': 'Сортировка',
    'products.clear': 'Очистить',
    'products.newest': 'Новинки',
    'products.priceLowHigh': 'Цена: от низкой к высокой',
    'products.priceHighLow': 'Цена: от высокой к низкой',
    'products.newTag': 'Новинка',
    'products.noProducts': 'Товары не найдены',
    'products.viewAll': 'Вся коллекция',
    'products.shopWallets': 'ВСЕ КОШЕЛЬКИ',
    'products.shopBelts': 'ВСЕ РЕМНИ',
    'products.shopBags': 'ВСЕ СУМКИ',
    'products.shopSpringSummer2026': 'ОСЕНЬ-ЗИМА 26/27',
    'products.productCount': 'товаров',
    'products.categoryIntroBags': 'Роскошные сумки из Италии — Renato Angi из натуральной кожи; другие бренды указаны на странице товара.',
    'products.categoryIntroBelts': 'Классические итальянские ремни.',
    'products.categoryIntroWallets': 'Компактные кожаные кошельки — полный размер на каждой странице.',
    'products.categoryIntroSs26': 'Новая коллекция осень–зима — только из Италии.',
    'products.categoryIntroSale': 'Скидки на выбранные сумки и аксессуары.',
    'products.categoryIntroAll': 'Вся коллекция — сумки, ремни и кошельки из Италии.',
    'products.addToCart': 'Добавить в корзину',
    'products.outOfStock': 'Нет в наличии',
    'products.addedToCart': 'Добавлено в корзину',
    'products.stockWarning': 'Осталось только',
    'products.stockLeft': 'в наличии',
    'products.description': 'Описание',
    'products.related': 'Похожие товары',
    'products.shareViaWhatsApp': 'Поделиться в WhatsApp',
    'products.purchaseTrustLine': 'Бесплатная доставка от ₪500 · Безопасная оплата',
    'products.trustLeather': 'Итальянская кожа',
    'products.trustShipping': 'Бесплатная доставка от ₪500',
    'products.trustReturns': 'Обмен в течение 14 дней',
    'products.trustPayment': 'Безопасная оплата',
    'products.youSave': 'Экономия',
    'products.whatsappContactCta': 'Консультация в WhatsApp',
    'products.inYourCart': 'Уже в вашей корзине',
    'products.materialLeather': 'Натуральная кожа',
    'products.materialFaux': 'Искусственная кожа',
    'products.color': 'Цвет',
    'products.size': 'Размер',
    'products.notifyWhenBack': 'Сообщить о поступлении',
    'products.units': 'штук',
    'products.zoomIn': 'Увеличить',
    'products.zoomOut': 'Уменьшить',
    'products.close': 'Закрыть',
    'products.previousImage': 'Предыдущее фото',
    'products.nextImage': 'Следующее фото',
    'products.zoomInstructions': 'Нажмите + или - для увеличения',
    'products.wheelZoom': 'Колесико мыши для зума',
    'products.dragMove': 'Перетащите для перемещения',
    'products.galleryScrollHint': 'Прокрутите вниз, чтобы увидеть другие фото',
    'products.gallerySwipeHint': 'Смахните в сторону для других фото',
    'products.noProductsInCategory': 'Товары в этой категории не найдены',
    'products.resetFilters': 'Сбросить фильтры',
    'products.addToCartShort': 'В корзину',
    'products.soldOut': 'Нет в наличии',
    'products.sale': 'SALE',
    'products.quickView': 'Быстрый просмотр',
    'products.addingToCart': 'Добавляется в корзину',
    'products.includingVAT': 'Включая НДС',
    'products.inStock': 'В наличии',
    'products.shippingAndReturns': 'Доставка и возврат',
    'products.freeShippingOver': 'Бесплатная доставка от ₪500 • Возврат в течение 14 дней',
    'products.shipping': 'Доставка',
    'products.returns': 'Возврат',
    'products.recommended': 'Рекомендуется',
    'products.complementaryCollection': 'Дополнительная коллекция',
    'products.allProducts': 'Все товары',
    
    // About Page
    'about.ourStory': 'Наша история',
    'about.ourHeritage': 'Наше наследие',
    'about.heritageText1': 'История компании "Klumit", принадлежащей Моше Хаяту, начинается более 40 лет назад. Выросший из израильского мира моды, Моше понял необходимость связи между местной аудиторией и высочайшим международным стандартом – традиционным итальянским мастерством работы с кожей.',
    'about.heritageText2': 'За десятилетия деятельности Klumit стала одной из старейших и самых уважаемых компаний в Израиле в области импорта модных аксессуаров. Мы специализируемся на импорте сумок и кошельков от ведущих итальянских брендов, веря, что каждая сумка – это не просто аксессуар, а выражение наследия, качества и личного стиля.',
    'about.heritageText3': 'Наши коллекции отражают древнюю итальянскую традицию, сочетающуюся с современным и функциональным дизайном. Каждый товар, который мы импортируем, проходит тщательный отбор, чтобы гарантировать бескомпромиссное качество.',
    'about.image1Alt': 'Моше Хаят и Лело Корилано',
    'about.image1Caption': 'Моше Хаят и Лело Корилано, президент Carlino Group',
    'about.image2Alt': 'Моше Хаят',
    'about.image2Caption': 'Моше Хаят с Филиппо Анджи, сыном Ренато Анджи и действующим менеджером компании',
    'about.image3Alt': 'Моше Хаят с владельцем Renato Angi',
    'about.image3Caption': 'Моше Хаят с Ренато Анджи, владельцем Renato Angi',
    'about.exclusiveText': 'Как эксклюзивные импортеры в Израиле брендов RENATO ANGI и CARLINO GROUP, мы привозим вам лучшее итальянское мастерство – роскошные сумки, которые приходят прямо из Италии. Каждый предмет сочетает элегантный и классический дизайн, премиальную итальянскую кожу и бескомпромиссное качество.',
    'about.collectionsText': 'Наши коллекции отражают древнюю итальянскую традицию, сочетающуюся с современным и функциональным дизайном. Каждый товар, который мы импортируем, проходит тщательный отбор, чтобы гарантировать бескомпромиссное качество.',
    'about.ourFamily': 'Наша семья, ваша сумка',
    'about.whatMakesUsUnique': 'Что нас отличает',
    'about.whatMakesUsUniqueTitle': 'Что нас отличает',
    'about.brandSelection': 'Выбор брендов',
    'about.brandSelectionText': 'Эксклюзивное представительство ведущих итальянских домов моды, таких как RENATO ANGI и CARLINO GROUP.',
    'about.fashionAlignment': 'Соответствие моде',
    'about.fashionAlignmentText': 'Постоянное обновление коллекций в соответствии с международными тенденциями, сохраняя вневременной классический дизайн.',
    'about.serviceStandard': 'Стандарт обслуживания',
    'about.serviceStandardText': 'Широкое распространение в бутиках и магазинах роскоши, основанное на профессионализме и бескомпромиссной надежности.',
    'about.ourCommitment': 'Наша приверженность',
    'about.ourCommitmentTitle': 'Наша приверженность',
    'about.commitmentText': 'Мы обязуемся предоставить вам исключительный опыт покупок и сумку, которая будет сопровождать вас долгие годы. Каждая сумка, которую мы импортируем, является выражением нашей любви к мастерству работы с кожей и славной итальянской традиции.',
    
    // Shipping Page
    'shipping.title': 'Доставка',
    'shipping.deliveryTimes': 'Сроки доставки',
    'shipping.deliveryTimesText': 'Доставка на дом на следующий день: заказ, подтверждённый сегодня, прибудет в следующий рабочий день.',
    'shipping.costs': 'Стоимость доставки',
    'shipping.freeShippingOver': 'Бесплатная доставка для заказов свыше ₪500',
    'shipping.homeDelivery': 'Доставка на дом:',
    'shipping.pickup': 'Самовывоз из магазина на Геула 45, Тель-Авив (вс–чт 10:00–17:00), оплата на сайте:',
    'shipping.pickupPrice': 'Бесплатно',
    'shipping.tracking': 'Отслеживание доставки',
    'shipping.trackingText': 'После оформления заказа вы получите email с номером отслеживания. Вы можете отслеживать статус доставки по ссылке в email или в личном кабинете.',
    'shipping.moreQuestions': 'Дополнительные вопросы',
    'shipping.moreQuestionsText': 'По вопросам доставки свяжитесь с нами в WhatsApp:',
    
    // Returns Page
    'returns.title': 'Политика возврата и обмена',
    'returns.intro': 'Сайт "Klumit" делает все, чтобы вы были довольны покупкой. Однако, если вы хотите внести изменения в заказ, вот официальная политика сайта, действующая в соответствии с Законом о защите прав потребителей:',
    'returns.conditions': 'Условия для обмена или возврата',
    'returns.conditionsText': 'Любой запрос на обмен или возврат будет рассмотрен только в том случае, если товар соответствует следующим условиям:',
    'returns.conditionNew': 'Товар совершенно новый, не использовался, не поврежден и находится в оригинальной упаковке.',
    'returns.conditionTag': 'Оригинальная бирка прикреплена к товару и не была удалена.',
    'returns.conditionInspection': 'Проверка качества: каждый возвращенный товар проходит тщательную проверку. Товар, который прибывает с запахом духов, сигарет, следами макияжа или без оригинальной упаковки (включая пластиковые защитные элементы на застежках, если они были) - не будет принят. В таком случае товар будет отправлен обратно клиенту, который несет расходы на доставку.',
    'returns.cancellation': 'Отмена сделки и возврат средств (дорогой путь)',
    'returns.cancellationText': 'Отмена сделки для возврата средств будет возможна в течение 14 дней с момента получения товара, при условии следующих вычетов:',
    'returns.cancellationFee': 'Комиссия за отмену: согласно закону, будет вычтена комиссия за отмену в размере 5% от цены товара или ₪100 - в зависимости от того, что меньше.',
    'returns.cancellationProcessing': 'Комиссия за обработку: если сделка была совершена кредитной картой, также будут вычтены комиссии за обработку кредитной карты, взимаемые с компании за сделку (до 2.5%).',
    'returns.cancellationShipping': 'Расходы на доставку: оригинальные расходы на доставку (если были оплачены) не возвращаются. Стоимость доставки обратно на склад компании несет исключительно клиент.',
    'returns.exchange': 'Обмен товара или получение кредитного ваучера (выгодный путь)',
    'returns.exchangeText': 'Чтобы избежать комиссий за отмену и обработку, мы разрешаем обменять товар или получить кредитный ваучер (Credit) для будущих покупок на сайте на полную стоимость товара (без вычета комиссии за отмену).',
    'returns.exchangeTime': 'Обмен/кредит будет возможен в течение 14 дней с момента получения товара.',
    'returns.exchangeSale': 'Для товаров, приобретенных во время распродаж конца сезона (Sale) или в Outlet, обмен/кредит будет доступен только в течение двух дней (48 часов) с момента получения.',
    'returns.process': 'Как действовать',
    'returns.processNote': 'Обратите внимание: никакой возврат или обмен не будет принят без предварительной координации со службой поддержки клиентов.',
    'returns.processWhatsApp': 'Пожалуйста, свяжитесь со службой поддержки клиентов в WhatsApp по номеру: 054-990-3139 (WhatsApp) для открытия запроса и получения одобрения.',
    'returns.processOptions': 'Варианты возврата/обмена после одобрения:',
    'returns.processPhysical': 'Физический визит: посетите наш Showroom по адресу Геула 45, Тель-Авив, только по предварительной записи.',
    'returns.processCourier': 'Служба курьера: вы можете договориться о курьере, который заберет товар у вас за стоимость ₪29.90 (эта стоимость не будет возвращена и будет вычтена из кредита/возврата).',
    'returns.notes': 'Дополнительные примечания',
    'returns.noteMinPrice': 'Нет возврата средств за товары стоимостью менее ₪50.',
    'returns.noteAccessories': 'Аксессуары, извлеченные из упаковки, не подлежат возврату.',
    'returns.noteWarranty': 'Нет гарантии на потерю/падение камней, шпилек или декоративных застежек после использования товара.',
    
    // Terms Page
    'terms.title': 'Условия использования',
    'terms.introduction': 'Введение',
    'terms.introductionText': 'Добро пожаловать на сайт Klumit. Использование этого сайта подчиняется условиям, изложенным ниже. Использование сайта означает полное согласие с этими условиями.',
    'terms.websiteUse': 'Использование сайта',
    'terms.websiteUseText': 'Вы соглашаетесь использовать сайт только в законных целях и не:',
    'terms.websiteUseCopyright': 'Нарушать авторские права или другие права интеллектуальной собственности',
    'terms.websiteUseIllegal': 'Загружать или распространять вредоносный, оскорбительный или незаконный контент',
    'terms.websiteUseUnauthorized': 'Пытаться получить доступ к защищенным областям сайта без авторизации',
    'terms.orders': 'Заказы и платежи',
    'terms.ordersText': 'Все заказы на сайте подлежат нашему одобрению. Мы оставляем за собой право отменить заказ в любое время, включая случаи:',
    'terms.ordersUnavailable': 'Недоступность товара',
    'terms.ordersPriceError': 'Ошибка в цене товара',
    'terms.ordersTechnical': 'Технические проблемы или проблемы безопасности',
    'terms.prices': 'Цены',
    'terms.pricesText': 'Все цены на сайте указаны в израильских шекелях (₪) и включают НДС, если не указано иное. Мы оставляем за собой право изменять цены в любое время без предварительного уведомления.',
    'terms.copyright': 'Авторские права',
    'terms.copyrightText': 'Весь контент на сайте, включая тексты, изображения, логотипы и дизайн, защищен авторским правом и интеллектуальной собственностью. Запрещается копировать, воспроизводить или использовать контент без явного письменного разрешения.',
    'terms.delivery': 'Политика доставки товара/услуги',
    'terms.deliveryText': 'Товары будут отправлены клиенту через признанную курьерскую компанию. Максимальное время доставки с момента покупки до прибытия товара в пункт назначения составляет до 14 рабочих дней.',
    'terms.deliveryFree': 'Бесплатная доставка предлагается для заказов свыше ₪500. При меньшей сумме доставка на дом стоит ₪19. Доставка на следующий день: заказ прибывает в рабочий день после подтверждения.',
    'terms.deliveryHome': 'Доставка на дом',
    'terms.deliveryTracking': 'После оформления заказа вы получите email с номером отслеживания для отслеживания статуса доставки.',
    'terms.deliveryLink': 'Для получения дополнительной информации см. страницу доставки.',
    'terms.ageLimit': 'Возрастное ограничение',
    'terms.ageLimitText': 'Покупки в кредит на этом сайте разрешены только лицам в возрасте 18 лет и старше. При совершении покупки вы подтверждаете, что вам 18 лет или больше, и что у вас есть законное право совершить покупку. Мы оставляем за собой право отменять заказы, если выяснится, что покупатель не соответствует возрастным требованиям.',
    'terms.liability': 'Ответственность бизнеса',
    'terms.liabilityText': 'Мы делаем все возможное, чтобы представить точную информацию о товарах. Однако мы не несем ответственности за ошибки или неточности в информации, отображаемой на сайте.',
    'terms.liabilityDisclaimer': 'Компания и/или любое лицо от ее имени не несут ответственности за любой прямой и/или косвенный ущерб, причиненный в результате использования услуги и/или использования товара, приобретенного на сайте, включая, но не ограничиваясь:',
    'terms.liabilityMisuse': 'Ущерб, возникший в результате неправильного использования товара',
    'terms.liabilityDataLoss': 'Ущерб, возникший в результате потери информации или данных',
    'terms.liabilityTechnical': 'Ущерб, возникший в результате технических проблем или сбоев на сайте',
    'terms.liabilityDelivery': 'Ущерб, возникший в результате задержек доставки или потери отправления',
    'terms.liabilityWarranty': 'Ответственность за товары ограничена только периодом гарантии, указанным производителем.',
    'terms.cancellation': 'Условия отмены сделки',
    'terms.cancellationText': 'Отмена сделки будет осуществлена в соответствии с Законом о защите прав потребителей 1981 года. Сделка может быть отменена в течение 14 дней с момента получения товара или совершения покупки, в зависимости от того, что наступит позже.',
    'terms.cancellationProcess': 'Для отмены сделки необходимо отправить письменное уведомление (по электронной почте или почтой) в компанию. Товар должен быть в оригинальном состоянии, неиспользованным, со всеми оригинальными бирками и упаковкой.',
    'terms.cancellationRefund': 'После отмены сделки компания вернет клиенту сумму платежа в течение 14 дней с момента получения товара обратно или получения уведомления об отмене, в зависимости от того, что наступит позже.',
    'terms.cancellationShipping': 'Расходы на доставку не будут возвращены клиенту, если только сделка не была отменена по причине, связанной с компанией.',
    'terms.cancellationLink': 'Для получения дополнительной информации см. страницу возврата.',
    'terms.privacy': 'Политика конфиденциальности',
    'terms.privacyText': 'Защита вашей конфиденциальности важна для нас. Вся информация, которую вы предоставляете нам, хранится безопасно и используется только для следующих целей:',
    'terms.privacyOrder': 'Обработка и выполнение заказов',
    'terms.privacySupport': 'Обслуживание клиентов и поддержка',
    'terms.privacyUpdates': 'Отправка обновлений и акций (только если вы дали согласие)',
    'terms.privacyImprove': 'Улучшение опыта использования сайта',
    'terms.privacyNoShare': 'Мы не будем продавать, сдавать в аренду или делиться вашей личной информацией с третьими лицами в маркетинговых целях, если только это не требуется по закону или если мы не получили ваше явное согласие.',
    'terms.privacySecure': 'Информация хранится в защищенных системах.',
    'terms.privacyLink': 'Для получения дополнительной информации см. нашу полную политику конфиденциальности.',
    'terms.changes': 'Изменения в условиях',
    'terms.changesText': 'Мы оставляем за собой право обновлять условия в любое время. Изменения вступают в силу немедленно после публикации на сайте. Рекомендуется периодически просматривать условия.',
    'terms.law': 'Применимое право',
    'terms.lawText': 'Эти условия подчиняются законам Государства Израиль. Любой спор, возникающий в результате использования сайта, будет разрешен в компетентных судах Израиля.',
    'terms.contact': 'Контакты',
    'terms.contactText': 'По вопросам или разъяснениям относительно этих условий, пожалуйста, свяжитесь с нашей службой поддержки клиентов:',
    'terms.companyName': 'Klumit',
    'terms.address': 'Адрес: ул. Геула 45, Тель-Авив Яффо 6330447',
    'terms.phone': 'WhatsApp: 054-990-3139',
    'terms.fax': '',
    'terms.email': 'Email: klumitltd@gmail.com',
    
    // Privacy Page
    'privacy.title': 'Политика конфиденциальности',
    'privacy.introduction': 'Введение',
    'privacy.introductionText': 'Klumit обязуется защищать вашу конфиденциальность. Эта политика конфиденциальности объясняет, как мы собираем, используем, защищаем и делимся вашей личной информацией при использовании нашего сайта.',
    'privacy.lastUpdated': 'Последнее обновление',
    'privacy.whatWeCollect': 'Какую информацию мы собираем',
    'privacy.whatWeCollectText': 'Мы собираем следующую информацию:',
    'privacy.personalInfo': 'Личная информация: имя, адрес электронной почты, номер телефона, адрес доставки',
    'privacy.paymentInfo': 'Платежная информация: данные платежа обрабатываются через защищенный Grow-il',
    'privacy.technicalInfo': 'Техническая информация: IP-адрес, тип браузера, операционная система, посещенные страницы',
    'privacy.usageInfo': 'Информация об использовании: как вы используете сайт, товары, которые вы просматриваете',
    'privacy.howWeUse': 'Как мы используем информацию',
    'privacy.howWeUseText': 'Мы используем вашу личную информацию для следующих целей:',
    'privacy.useOrder': 'Обработка и выполнение заказов',
    'privacy.useSupport': 'Обслуживание клиентов и поддержка',
    'privacy.useUpdates': 'Отправка обновлений и акций (только если вы дали согласие)',
    'privacy.useImprove': 'Улучшение опыта использования сайта и обслуживания клиентов',
    'privacy.useSecurity': 'Предотвращение мошенничества и защита сайта',
    'privacy.sharing': 'Обмен информацией с третьими лицами',
    'privacy.sharingText': 'Мы не будем продавать, сдавать в аренду или делиться вашей личной информацией с третьими лицами в маркетинговых целях, если только:',
    'privacy.sharingLegal': 'Требуется по закону или судебному решению',
    'privacy.sharingConsent': 'Мы получили ваше явное согласие',
    'privacy.sharingServices': 'Информация необходима для предоставления основных услуг (таких как компании доставки или защищенные платежные системы)',
    'privacy.sharingServicesText': 'Мы используем Shopify для хранения данных, Grow-il для платежей и Supabase для аутентификации пользователей. Все эти сервисы соответствуют строгим стандартам безопасности.',
    'privacy.security': 'Безопасность информации',
    'privacy.securityText': 'Мы применяем передовые технологические и организационные меры безопасности для защиты вашей личной информации от несанкционированного доступа, неправомерного использования, изменения или уничтожения. Информация хранится в защищенных системах, и доступ к ней ограничен только уполномоченными сотрудниками.',
    'privacy.rights': 'Ваши права',
    'privacy.rightsText': 'Вы имеете следующие права в отношении вашей личной информации:',
    'privacy.rightView': 'Право просматривать вашу личную информацию',
    'privacy.rightCorrect': 'Право исправлять неточную или устаревшую информацию',
    'privacy.rightDelete': 'Право удалять вашу личную информацию (с учетом правовых ограничений)',
    'privacy.rightObject': 'Право возражать против обработки вашей личной информации',
    'privacy.rightWithdraw': 'Право отозвать согласие на использование информации в маркетинговых целях',
    'privacy.rightsContact': 'Для осуществления ваших прав, пожалуйста, свяжитесь с нашей службой поддержки клиентов.',
    'privacy.cookies': 'Файлы cookie',
    'privacy.cookiesText': 'Наш сайт использует файлы cookie для улучшения вашего опыта. Файлы cookie - это небольшие файлы, которые сохраняются на вашем компьютере и помогают нам запоминать ваши предпочтения и улучшать производительность сайта. Вы можете настроить браузер на отклонение файлов cookie, но это может повлиять на функциональность сайта.',
    'privacy.changes': 'Изменения в политике конфиденциальности',
    'privacy.changesText': 'Мы оставляем за собой право обновлять политику конфиденциальности в любое время. Изменения вступают в силу немедленно после публикации на сайте. Рекомендуется периодически просматривать политику конфиденциальности, чтобы оставаться в курсе.',
    'privacy.contact': 'Контакты',
    'privacy.contactText': 'По вопросам или запросам относительно политики конфиденциальности или осуществления ваших прав, пожалуйста, свяжитесь с нашей службой поддержки клиентов:',
    'privacy.companyName': 'Klumit',
    'privacy.address': 'Адрес: ул. Геула 45, Тель-Авив Яффо 6330447',
    'privacy.phone': 'WhatsApp: 054-990-3139',
    'privacy.fax': '',
    'privacy.email': 'Email: klumitltd@gmail.com',
    
    // Accessibility Page
    'accessibility.title': 'Заявление о доступности',
    'accessibility.commitment': 'Наша приверженность доступности',
    'accessibility.commitmentText': 'Klumit Ltd. обязуется сделать сайт доступным для людей с ограниченными возможностями и работает над адаптацией к требованиям израильского стандарта (SI 5568) и рекомендациям WCAG 2.1 уровня AA.',
    'accessibility.actions': 'Действия по обеспечению доступности',
    'accessibility.actionKeyboard': 'Адаптация для навигации только с клавиатуры',
    'accessibility.actionScreenReader': 'Поддержка программ чтения с экрана и вспомогательного программного обеспечения',
    'accessibility.actionAlt': 'Добавление альтернативных описаний (alt) к изображениям',
    'accessibility.actionHeadings': 'Правильная иерархическая структура заголовков',
    'accessibility.actionContrast': 'Подходящий цветовой контраст',
    'accessibility.actionSkip': 'Возможность пропустить прямо к основному содержимому страницы',
    'accessibility.actionForms': 'Четкая маркировка полей форм',
    'accessibility.actionErrors': 'Доступные сообщения об ошибках',
    'accessibility.keyboard': 'Навигация с клавиатуры',
    'accessibility.keyboardTab': 'Tab - переход к следующему элементу',
    'accessibility.keyboardShiftTab': 'Shift + Tab - переход к предыдущему элементу',
    'accessibility.keyboardEnter': 'Enter - активация ссылки или кнопки',
    'accessibility.keyboardEscape': 'Escape - закрытие всплывающих окон',
    'accessibility.browsers': 'Поддерживаемые браузеры',
    'accessibility.browsersText': 'Сайт адаптирован для просмотра в браузерах Chrome, Firefox, Safari и Edge в их последних версиях.',
    'accessibility.contact': 'Контакты по вопросам доступности',
    'accessibility.contactText': 'Если вы столкнулись с проблемой доступности или у вас есть предложения по улучшению, мы будем рады услышать от вас:',
    'accessibility.contactEmail': 'Email:',
    'accessibility.contactPhone': 'Телефон:',
    'accessibility.update': 'Последнее обновление',
    'accessibility.updateText': 'Это заявление о доступности было последний раз обновлено: январь 2026',
    
    // Product Details
    'products.technicalSpecs': 'Технические характеристики',
    'products.designDetails': 'Дизайн и детали',
    'products.closureFit': 'Застежка и посадка',
    'products.qualityFinish': 'Качество и отделка',
    'products.dimensions': 'Размеры',
    'products.dimLength': 'Длина',
    'products.dimWidth': 'Ширина',
    'products.dimHeight': 'Высота',
    
    // Membership
    'membership.topBar': 'Присоединяйтесь и получите 10% скидку на первую покупку',
    'membership.discount': '10%',
    'membership.firstPurchase': 'при первой покупке',

    // Promotion pop-up
    'promo.title': 'Скидка 20%',
    'promo.withCode': 'по промокоду',
    'promo.copy': 'Копировать',
    'promo.copied': 'Скопировано',
    'promo.terms': 'Действует до 3 декабря · Введите код при оформлении заказа',
    'promo.continue': 'Продолжить покупки',
    'promo.close': 'Закрыть',
    
    // Accessibility Links
    'skipToMain': 'Перейти к основному контенту',
    
    // Footer
    'footer.brand': 'KLUMIT',
    'footer.brandDesc': 'Эксклюзивный импортер роскошных сумок из Италии',
    'footer.site': 'SITE',
    'footer.shop': 'SHOP',
    'footer.home': 'Главная',
    'footer.products': 'Товары',
    'footer.cart': 'Корзина',
    'footer.myAccount': 'Мой аккаунт',
    'footer.contact': 'CONTACT',
    'footer.about': 'О нас',
    'footer.shipping': 'Доставка',
    'footer.returns': 'Возврат',
    'footer.faq': 'Вопросы и ответы',
    'footer.terms': 'Условия',
    'footer.privacy': 'Конфиденциальность',
    'footer.accessibility': 'Заявление о доступности',
    'footer.magazine': 'Журнал',
    'footer.viewersNow': 'просматривают',
    'footer.viewersOnSite': 'смотрят сейчас',
    'footer.copyright': 'Все права защищены',
    'footer.address': 'Адрес:',
    'footer.addressDetails': 'ул. Геула 45, Тель-Авив 6330447',
    'footer.hours': 'Часы работы:',
    'footer.hoursDetails': 'Вс-Чт: 10:00-17:00',
    'footer.fax': 'Факс:',
    'footer.phone': 'Телефон:',
    'footer.whatsapp': 'WhatsApp:',
    'footer.email': 'Email:',
    'footer.pciSecure': 'Покупки на сайте защищены стандартом PCI',
    'footer.accessibilityButton': 'Доступность',
    'footer.kClubTitle': 'THE K CLUB',
    'footer.kClubTagline': 'Присоединяйтесь и получите 10% скидку на первую покупку',
    'footer.firstName': 'Имя *',
    'footer.lastName': 'Фамилия *',
    'footer.phoneField': 'Мобильный телефон *',
    'footer.emailField': 'Электронная почта *',
    'footer.consent': 'Я согласен/на на получение рекламного контента',
    'footer.join': 'Хочу присоединиться!',
    'footer.joinSuccess': 'Спасибо! Вы вступили в The K Club',
    'footer.joinError': 'Что-то пошло не так, попробуйте снова',
    'footer.errorFirstName': 'Пожалуйста, укажите имя',
    'footer.errorLastName': 'Пожалуйста, укажите фамилию',
    'footer.errorEmail': 'Пожалуйста, укажите электронную почту',
    'footer.errorEmailInvalid': 'Неверный адрес электронной почты',
    'footer.errorPhone': 'Пожалуйста, укажите номер телефона',
    'footer.errorPhoneInvalid': 'Неверный номер телефона',
  },
};

export function getTranslation(lang: Language, key: keyof Translations): string {
  return translations[lang][key];
}
