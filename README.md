# Add to Cart Button for Shopify

A functional "Add to Cart" button for Shopify themes that automatically adds buttons to product cards in collections. Enhanced version with Shopify event system integration and improved error handling.

## Features

- ✅ **Automatic availability detection** - Properly handles `available` and `inventory_quantity` properties
- ✅ **Multiple button states** - Available, loading, success, error, unavailable
- ✅ **Shopify integration** - PUB_SUB_EVENTS and cart performance support
- ✅ **Improved error handling** - Detailed error messages and event publishing
- ✅ **Visual indicators** - Loading spinner, success/error animations
- ✅ **Accessibility (A11y)** - ARIA attributes and keyboard navigation support
- ✅ **Responsive design** - Works on all devices
- ✅ **Functional programming** - Clean, testable code
- ✅ **Diagnostics** - Built-in logging for troubleshooting

## Installation

1. Add files to your Shopify theme:

   - `atc-buttons.js` - Main JavaScript code
   - `atc-buttons.css` - Button styles

2. Connect files in your theme:

```liquid
<!-- In head or before closing body tag -->
<link rel="stylesheet" href="{{ 'atc-buttons.css' | asset_url }}">
<script src="{{ 'atc-buttons.js' | asset_url }}" defer></script>
```

**Note:** The button is fully compatible with `product-form.js` and uses the same API and event system.

## Configuration

Edit the `CONFIG` object in `atc-button.js`:

```javascript
const CONFIG = {
  SECTION_ID: "template--19081073950950__featured_collection", // Your section ID
  SELECTORS: {
    PRODUCT_CARDS: (id) => `#shopify-section-${id} .card-wrapper`,
    PRODUCT_LINK: "[id^='CardLink']",
    BUTTON_CONTAINER: ".card > .card__content > .card__information",
  },
  BUTTON: {
    TEXT: "Add to Cart",
    CLASS: "atc-button",
    DISABLE_DURATION: 200,
    LOADING_TEXT: "Adding...",
    SUCCESS_TEXT: "Added!",
    ERROR_TEXT: "Error",
  },
  API: {
    PRODUCT: (handle) => `/products/${handle}.json`,
    CART_ADD: "/cart/add.js",
  },
  DEFAULT_QTY: 1,
  INVENTORY: {
    OUT_OF_STOCK: 0,
  },
  DEBUG: {
    ENABLED: true, // Set to false to disable detailed logging
    LOG_AVAILABILITY: true,
    LOG_PRODUCT_DATA: true,
  },
};
```

## Code Architecture

The code is organized in logical modules for better readability and maintenance:

### 📁 **File Structure:**

```
atc-button.js
├── CONFIGURATION
│   └── CONFIG object with settings
├── UTILITIES
│   ├── $() - Safe querySelector
│   ├── $$() - Safe querySelectorAll
│   ├── extractHandle() - Extract handle from URL
│   └── debugLog() - Logging with DEBUG check
├── PRODUCT & VARIANT LOGIC
│   ├── fetchProduct() - Get product data
│   ├── isAvailable() - Check availability
│   └── getAvailabilityText() - Availability text
├── BUTTON STATE MANAGEMENT
│   └── getButtonState() - Determine button state
├── BUTTON CREATION
│   ├── createSpinnerHTML() - Spinner HTML
│   └── createButton() - Create button
├── CART & API LOGIC
│   ├── getActiveCart() - Get active cart
│   ├── createFetchConfig() - Fetch configuration
│   ├── addToCart() - Add to cart
│   └── handleCartSuccess() - Handle success
├── EVENT HANDLERS
│   ├── createClickHandler() - Click handler
│   ├── updateButtonState() - Update state
│   ├── cleanupButton() - Cleanup
│   └── restoreButtonState() - Restore state
└── MAIN LOGIC
    ├── setupProductCard() - Setup card
    └── init() - Initialization
```

### 🎯 **Architecture Principles:**

1. **Modularity** - Each function has a single responsibility
2. **Pure functions** - Minimal side effects
3. **Safety** - Null/undefined checks
4. **Documentation** - JSDoc comments for all functions
5. **Flexibility** - Easy to configure and extend

### 🔧 **CSS Architecture:**

```css
/* CSS variables for centralized management */
:root {
  --atc-color-primary: #000;
  --atc-color-success: #10b981;
  --atc-color-error: #ef4444;
  /* ... other variables */
}

/* Logical sections */
├── CSS VARIABLES
├── BASE BUTTON STYLES
├── BUTTON STATES
├── LOADING SPINNER
├── INTERACTIVE STATES
├── ANIMATIONS
├── RESPONSIVE DESIGN
└── ACCESSIBILITY SUPPORT
```

## Button States

### Available (`atc-button--available`)

- Black button with white text
- Shows when variant is available for sale

### Loading (`atc-button--loading`)

- Gray button with spinner
- Shows during cart addition
- Text: "Adding..."

### Success (`atc-button--success`)

- Green button with pulse animation
- Shows after successful addition
- Text: "Added!"

### Error (`atc-button--error`)

- Red button with shake animation
- Shows on addition error
- Text: "Error"

### Unavailable (`atc-button--unavailable`)

- Gray button, inactive
- Shows when variant is unavailable
- Text: "Out of Stock" or "Sold Out"

## Availability Logic

The code uses enhanced logic based on `product-form.js`:

```javascript
const isAvailable = (variant) => {
  if (!variant) return false;
  if (variant.available === false) return false;
  if (variant.inventory_quantity === 0) return false;
  if (variant.inventory_policy === "deny" && variant.inventory_quantity <= 0)
    return false;
  return true;
};
```

### Key Points:

1. **`available`** - Primary property for availability determination
2. **`inventory_quantity`** - Product stock quantity
3. **`inventory_policy`** - Inventory policy ('deny' or 'continue')

## Shopify Event System Integration

The button integrates with Shopify's event system for better interaction:

```javascript
// Publish error event
if (window.publish && window.PUB_SUB_EVENTS) {
  window.publish(window.PUB_SUB_EVENTS.cartError, {
    source: "atc-button",
    productVariantId: variantId,
    errors: error.message,
  });
}

// Publish cart update event
if (window.publish && window.PUB_SUB_EVENTS) {
  window.publish(window.PUB_SUB_EVENTS.cartUpdate, {
    source: "atc-button",
    productVariantId: variantId,
    cartData: result,
  });
}
```

### Full Compatibility with product-form.js

The button uses exactly the same API as `product-form.js`:

1. **FormData instead of JSON** - For better Shopify compatibility
2. **sections_url parameter** - For proper section updates
3. **setActiveElement** - For focus state preservation
4. **CartPerformance** - For performance measurement
5. **Correct event sequence** - Exactly the same as in product-form.js

This ensures the button works without conflicts with cart-drawer and other Shopify components.

## Improved Error Handling

The code includes detailed error handling with visual indicators:

```javascript
try {
  const result = await addToCart(variant.id);
  // Successful addition
} catch (error) {
  // Show error with animation
  const errorState = getButtonState(variant, false, true);
  button.textContent = CONFIG.BUTTON.ERROR_TEXT;
  button.className = errorState.className;

  // Publish error event
  if (window.publish && window.PUB_SUB_EVENTS) {
    window.publish(window.PUB_SUB_EVENTS.cartError, {
      source: "atc-button",
      productVariantId: variant.id,
      errors: error.message,
    });
  }
}
```

## Visual Indicators

### Loading Spinner

```html
<span class="loading__spinner hidden">
  <svg class="spinner" viewBox="0 0 66 66">
    <circle
      class="path"
      fill="none"
      stroke-width="6"
      cx="33"
      cy="33"
      r="30"
    ></circle>
  </svg>
</span>
```

### Animations

- **Success**: `successPulse` - Smooth scale up and down
- **Error**: `errorShake` - Left-right shake
- **Loading**: `spin` - Spinner rotation

## Troubleshooting

The code includes detailed logging for troubleshooting:

```javascript
// Log examples
console.log(`Product data for ${handle}:`, data.product);
console.log(
  `Product ${handle}: variant ${variant.id} available: ${isAvailable(variant)}`
);
console.warn("Could not extract product handle from link");
console.error("Add to cart failed:", e);
```

### Logging Configuration

```javascript
DEBUG: {
  ENABLED: true, // Enable/disable logging
  LOG_AVAILABILITY: true, // Log variant availability
  LOG_PRODUCT_DATA: true, // Log product data
}
```

## Accessibility

Buttons include:

- ARIA attributes (`aria-label`, `aria-disabled`)
- Keyboard navigation support
- Focus states
- High contrast support
- Reduced motion support

## Testing Different Scenarios

For testing different scenarios:

1. **Normal stock**: `available = true`, `inventory_quantity > 0`
2. **Out of stock**: `available = false` or `inventory_quantity = 0`
3. **Network error**: Disconnect internet during addition
4. **Server error**: Invalid variant ID

## Supported Browsers

- Chrome 88+
- Firefox 85+
- Safari 14+
- Edge 88+

## License

MIT License - Use freely in your projects.

## Support

If you have questions or issues, create an issue in the repository.

## Recent Updates

### v2.4.0 - English comments and code simplification

- ✅ **English comments** - All comments translated to English for better international collaboration
- ✅ **Code simplification** - Removed redundant functions and optimized logic flow
- ✅ **Streamlined button state management** - Simplified getButtonState function with early returns
- ✅ **Optimized error handling** - Inline error publishing instead of separate function
- ✅ **Cleaner CSS structure** - Simplified animations and removed unused variables
- ✅ **Better code organization** - Improved function placement and logical grouping
- ✅ **Reduced code complexity** - Fewer nested conditions and cleaner control flow

### v2.3.0 - Code optimization and refactoring

- ✅ **Complete code refactoring** - Improved structure, readability and performance
- ✅ **Modular architecture** - Logical sections with JSDoc comments
- ✅ **CSS variables** - Centralized style management through CSS custom properties
- ✅ **Optimized utilities** - Safe querySelector with fallback and debugLog function
- ✅ **Improved error handling** - Split logic into smaller functions
- ✅ **TypeScript-like comments** - Complete parameter and type documentation
- ✅ **Optimized selectors** - Better CSS selectors and structure

### v2.2.0 - Full compatibility with product-form.js

- ✅ **Full compatibility with product-form.js** - Using FormData, sections_url, and correct event sequence
- ✅ **CartPerformance integration** - Performance measurement support
- ✅ **Proper cart handling** - setActiveElement, is-empty class, redirect to cart
- ✅ **fetchConfig support** - Using native Shopify configurations
- ✅ **Improved error handling** - Exactly the same as in product-form.js

### v2.1.0 - Cart-drawer.js error fix

- ✅ **Fixed trapFocus error** - Safe handling of null containers when cart is empty
- ✅ **Patch for getFocusableElements** - Null check before calling querySelectorAll
- ✅ **Safe trapFocus wrapper** - Added safeTrapFocus function
- ✅ **Graceful degradation** - Button continues to work even with cart-drawer errors

### v2.0.0 - Improvements based on product-form.js

- ✅ **Shopify event system integration** - PUB_SUB_EVENTS support
- ✅ **Improved error handling** - Detailed error messages and event publishing
- ✅ **Visual indicators** - Loading spinner, success/error animations
- ✅ **Better button states** - Loading, success, error states
- ✅ **Improved availability logic** - Considering inventory_policy
- ✅ **Detailed logging** - Configurable logs for troubleshooting
- ✅ **Improved accessibility** - Better ARIA attributes and states

### v1.1.0 - Availability issues fix

- ✅ Fixed availability determination logic using `available`
- ✅ Added proper `inventory_quantity` handling
- ✅ Added detailed logging for troubleshooting
- ✅ Created test file for logic verification
