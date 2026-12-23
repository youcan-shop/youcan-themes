# kinder

## 1.6.0

### Minor Changes

- f8fe20d: Themes > Add presets

### Patch Changes

- b4db818: Themes > Fix page not being interactive below the header when the preview bar is open, and fix carousels getting stuck

## 1.5.0

### Minor Changes

- e4e6387: Add section presets

## 1.4.0

### Minor Changes

- 6c4c07c: Add dynamic image ratio support
- 2320eb1: Add YouTube video support
- b319415: All themes > add 404 template

### Patch Changes

- 6f3887b: Fix untranslated strings rendering as raw locale keys

## 1.3.0

### Minor Changes

- 2cf2a2a: Add language selector

## 1.2.5

### Patch Changes

- 8c42bcb: Bella, Camisa, Kinder > build breadcrumb and empty state links from `routes` and object URLs

## 1.2.4

### Patch Changes

- 6660d12: Aura, Bella, Camisa, Chameleon, Harmony, Kinder, Meraki, Mono > build links, forms and redirects from `routes`, object URLs and the locale root

## 1.2.3

### Patch Changes

- 86a345c: Kinder, Bella > show the coupon discount above the estimated total on the cart page

## 1.2.2

### Patch Changes

- cbfe61e: Bella, Camisa, Kinder, Mono > use the product description in the description meta tags on product pages (Camisa, Kinder) and add store and product structured data (ld+json)

## 1.2.1

### Patch Changes

- 4a5c8fc: All themes > show the amount a fixed coupon takes off instead of the coupon's value

## 1.2.0

### Minor Changes

- 601c3f4: Respect the focal point set in the gallery manager

### Patch Changes

- 3e31ee5: All themes > stop iOS from zooming in when tapping form fields on mobile

## 1.1.11

### Patch Changes

- 2ee8873: Product page > add YouTube videos support in the product media
- fe7afc4: Keep the default list styling in the product description so lists from the rich text editor show as written
- 203691e: - Truncate long product names in the shop bar so the buy button stays inside the floating bar
  - Add an aria-label to the breadcrumb back button

## 1.1.10

### Patch Changes

- 36be8ce: Add missing tag of content_for_footer

## 1.1.9

### Patch Changes

- 2a97afb: an `if` tag is used for printed boolean settings, and `1` or nothing is printed for them on every Liquid version

## 1.1.8

### Patch Changes

- b27f40f: the current sort is kept in pagination links, and on kinder product cards the stock and price of the right product are shown when every variant is sold out

## 1.1.7

### Patch Changes

- 24fc36d: footer menus, product thumbnails, collection pagination and collection product lists use supported Liquid, and the previous and next page links are no longer swapped

## 1.1.6

### Patch Changes

- 0bb924a: the homepage collection section lists all products by default, and empty product, collection and slide blocks show placeholder illustrations

## 1.1.5

### Patch Changes

- ce7c8f0: use float divisors and explicit conditions so math and conditions render the same under reference Liquid
- c4e86c6: use a float dividend for the review skeleton width

## 1.1.4

### Patch Changes

- 92e7497: print product, variant and cart data with the json filter

## 1.1.3

### Patch Changes

- 6d0a440: read product, variant and cart data in scripts as objects instead of parsing a JSON string

## 1.1.2

### Patch Changes

- 2276448: Fix cart page empty state detection and check the cart count instead of a null cart
- 5c550d9: Theme accessibility and performance improvements
- 9e0f0c7: Fix subtotal in product page

## 1.1.1

### Patch Changes

- 4265df8: Fix kinder on-brand color gen

## 1.1.0

### Minor Changes

- e4434c1: Kinder > Add submenu support

## 1.0.4

### Patch Changes

- 0ebfac8: Fix update quantity on cart page

## 1.0.3

### Patch Changes

- 4ee6bce: Fix product page js breaking when store lang is french

## 1.0.2

### Patch Changes

- 588de41: Added ability to hide faq section image
- 64158c2: Refactor how we derrive shade color from bg color

## 1.0.1

### Patch Changes

- 029b77a: Add support of "yc-sans" font
- ee2df10: Add missing avg rating label translation

## 1.0.0

### Major Changes

- 763e04b: Introducing Kinder, a theme for the little ones
- fd56de7: Release kinder
