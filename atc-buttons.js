/**
 * Add to Cart Button for Shopify

 */

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  SECTION_ID: "template--19081073950950__featured_collection",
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
    ENABLED: true,
    LOG_AVAILABILITY: true,
    LOG_PRODUCT_DATA: true,
  },
};

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Safe querySelector with fallback
 * @param {string} selector - CSS selector
 * @param {Element} parent - Parent element (default: document)
 * @returns {Element|null}
 */
const $ = (selector, parent = document) =>
  parent?.querySelector(selector) || null;

/**
 * Safe querySelectorAll with fallback
 * @param {string} selector - CSS selector
 * @param {Element} parent - Parent element (default: document)
 * @returns {Element[]}
 */
const $$ = (selector, parent = document) =>
  Array.from(parent?.querySelectorAll(selector) || []);

/**
 * Extract handle from product URL
 * @param {string} url - Product URL
 * @returns {string|null}
 */
const extractHandle = (url) => {
  if (typeof url !== "string") return null;
  const parts = url.split("/").filter(Boolean);
  return parts[parts.length - 1] || null;
};

/**
 * Log message only if DEBUG is enabled
 * @param {string} level - Log level ('log', 'warn', 'error')
 * @param {...any} args - Arguments to log
 */
const debugLog = (level, ...args) => {
  if (CONFIG.DEBUG.ENABLED) {
    console[level](...args);
  }
};

// ============================================================================
// PRODUCT & VARIANT LOGIC
// ============================================================================

/**
 * Fetch product data from Shopify API
 * @param {string} handle - Product handle
 * @returns {Promise<Object|null>}
 */
const fetchProduct = async (handle) => {
  try {
    const res = await fetch(CONFIG.API.PRODUCT(handle));
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

    const data = await res.json();
    debugLog("log", `Product data for ${handle}:`, data.product);
    return data.product;
  } catch (e) {
    debugLog("error", `Failed to fetch product ${handle}`, e);
    return null;
  }
};

/**
 * Check if variant is available for sale
 * @param {Object} variant - Product variant
 * @returns {boolean}
 */
const isAvailable = (variant) => {
  if (!variant) return false;
  if (variant.available === false) return false;
  if (variant.inventory_quantity === 0) return false;
  if (variant.inventory_policy === "deny" && variant.inventory_quantity <= 0)
    return false;
  return true;
};

/**
 * Get availability text for variant
 * @param {Object} variant - Product variant
 * @returns {string}
 */
const getAvailabilityText = (variant) => {
  if (!variant || !isAvailable(variant)) {
    return variant?.inventory_quantity === 0 ? "Sold Out" : "Out of Stock";
  }
  return CONFIG.BUTTON.TEXT;
};

// ============================================================================
// BUTTON STATE MANAGEMENT
// ============================================================================

/**
 * Determine button state based on variant and context
 * @param {Object} variant - Product variant
 * @param {boolean} isLoading - Is loading state
 * @param {boolean} hasError - Has error state
 * @returns {Object} {enabled, text, className}
 */
const getButtonState = (variant, isLoading = false, hasError = false) => {
  const available = isAvailable(variant);

  if (isLoading) {
    return {
      enabled: false,
      text: CONFIG.BUTTON.LOADING_TEXT,
      className: `${CONFIG.BUTTON.CLASS} atc-button--loading`,
    };
  }

  if (hasError) {
    return {
      enabled: false,
      text: CONFIG.BUTTON.ERROR_TEXT,
      className: `${CONFIG.BUTTON.CLASS} atc-button--error`,
    };
  }

  if (!available) {
    return {
      enabled: false,
      text: getAvailabilityText(variant),
      className: `${CONFIG.BUTTON.CLASS} atc-button--unavailable`,
    };
  }

  return {
    enabled: true,
    text: CONFIG.BUTTON.TEXT,
    className: `${CONFIG.BUTTON.CLASS} atc-button--available`,
  };
};

// ============================================================================
// BUTTON CREATION
// ============================================================================

/**
 * Create loading spinner HTML
 * @returns {string}
 */
const createSpinnerHTML = () => `
  <svg aria-hidden="true" focusable="false" class="spinner" viewBox="0 0 66 66" xmlns="http://www.w3.org/2000/svg">
    <circle class="path" fill="none" stroke-width="6" cx="33" cy="33" r="30"></circle>
  </svg>
`;

/**
 * Create add to cart button
 * @param {Object} variant - Product variant
 * @returns {HTMLButtonElement}
 */
const createButton = (variant) => {
  const { enabled, text, className } = getButtonState(variant);
  const btn = document.createElement("button");

  // Basic properties
  btn.textContent = text;
  btn.className = className;
  btn.disabled = !enabled;

  // Accessibility attributes
  btn.setAttribute("aria-label", text);
  if (!enabled) btn.setAttribute("aria-disabled", "true");

  // Add spinner
  const spinner = document.createElement("span");
  spinner.className = "loading__spinner hidden";
  spinner.innerHTML = createSpinnerHTML();
  btn.appendChild(spinner);

  return btn;
};

// ============================================================================
// CART & API LOGIC
// ============================================================================

/**
 * Get active cart component
 * @returns {Element|null}
 */
const getActiveCart = () =>
  document.querySelector("cart-notification") ||
  document.querySelector("cart-drawer");

/**
 * Create fetch configuration
 * @returns {Object}
 */
const createFetchConfig = () => {
  if (typeof fetchConfig === "function") {
    const config = fetchConfig("javascript");
    config.headers["X-Requested-With"] = "XMLHttpRequest";
    delete config.headers["Content-Type"];
    return config;
  }

  return {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest" },
  };
};

/**
 * Add product to cart via Shopify API
 * @param {number} variantId - Variant ID
 * @param {number} quantity - Quantity
 * @returns {Promise<Object>}
 */
const addToCart = async (variantId, quantity = CONFIG.DEFAULT_QTY) => {
  const cart = getActiveCart();

  // Create FormData like product-form.js
  const formData = new FormData();
  formData.append("id", variantId);
  formData.append("quantity", quantity);

  // Add sections and sections_url
  if (cart) {
    const sections =
      cart.getSectionsToRender?.()?.map((section) => section.id) || [];
    formData.append("sections", sections);
    formData.append("sections_url", window.location.pathname);
    cart.setActiveElement?.(document.activeElement);
  }

  // Setup configuration
  const config = createFetchConfig();
  config.body = formData;

  // Cart add URL
  const cartAddUrl = window.routes?.cart_add_url || CONFIG.API.CART_ADD;

  try {
    const res = await fetch(cartAddUrl, config);
    const result = await res.json();

    // Check for errors
    if (result.status) {
      if (window.publish && window.PUB_SUB_EVENTS) {
        window.publish(window.PUB_SUB_EVENTS.cartError, {
          source: "atc-button",
          productVariantId: variantId,
          errors: result.errors || result.description,
          message: result.message,
        });
      }
      throw new Error(
        `Cart error ${res.status}: ${result.description || "Unknown error"}`
      );
    }

    // Redirect if no cart
    if (!cart) {
      window.location = window.routes?.cart_url || "/cart";
      return result;
    }

    // Handle success
    await handleCartSuccess(variantId, result, cart);
    return result;
  } catch (e) {
    debugLog("error", "Add to cart failed:", e);
    throw e;
  }
};

/**
 * Handle successful cart addition
 * @param {number} variantId - Variant ID
 * @param {Object} result - API result
 * @param {Element} cart - Cart element
 */
const handleCartSuccess = async (variantId, result, cart) => {
  // Create performance marker
  const startMarker = window.CartPerformance?.createStartingMarker?.(
    "add:wait-for-subscribers"
  );

  // Publish update event
  if (window.publish && window.PUB_SUB_EVENTS) {
    await window.publish(window.PUB_SUB_EVENTS.cartUpdate, {
      source: "atc-button",
      productVariantId: variantId,
      cartData: result,
    });

    // Measure performance
    if (window.CartPerformance && startMarker) {
      window.CartPerformance.measureFromMarker(
        "add:wait-for-subscribers",
        startMarker
      );
    }
  }

  // Update cart display
  if (cart?.renderContents) {
    if (window.CartPerformance) {
      window.CartPerformance.measure("add:paint-updated-sections", () => {
        cart.renderContents(result);
      });
    } else {
      cart.renderContents(result);
    }
  }

  // Remove is-empty class
  if (cart?.classList.contains("is-empty")) {
    cart.classList.remove("is-empty");
  }
};

// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Update button state
 * @param {HTMLButtonElement} button - Button element
 * @param {Object} state - New state
 * @param {Element} spinner - Spinner element
 */
const updateButtonState = (button, state, spinner) => {
  button.disabled = !state.enabled;
  button.textContent = state.text;
  button.className = state.className;
  button.setAttribute("aria-label", state.text);
  button.setAttribute("aria-disabled", "true");

  if (spinner) spinner.classList.remove("hidden");
};

/**
 * Clean up button after operation
 * @param {HTMLButtonElement} button - Button element
 * @param {Element} spinner - Spinner element
 */
const cleanupButton = (button, spinner) => {
  button.classList.remove("loading");
  if (spinner) spinner.classList.add("hidden");
};

/**
 * Restore original button state
 * @param {HTMLButtonElement} button - Button element
 * @param {Object} originalState - Original state
 * @param {Element} spinner - Spinner element
 */
const restoreButtonState = (button, originalState, spinner) => {
  button.disabled = originalState.disabled;
  button.textContent = originalState.text;
  button.className = originalState.className;
  button.setAttribute("aria-label", originalState.ariaLabel);
  button.removeAttribute("aria-disabled");

  if (spinner) spinner.classList.add("hidden");
};

/**
 * Create click handler for button
 * @param {Object} variant - Product variant
 * @param {HTMLButtonElement} button - Button element
 * @returns {Function}
 */
const createClickHandler = (variant, button) => {
  return async (e) => {
    e.preventDefault();

    // Save original state
    const originalState = {
      text: button.textContent,
      className: button.className,
      disabled: button.disabled,
      ariaLabel: button.getAttribute("aria-label"),
    };

    const spinner = button.querySelector(".loading__spinner");

    // Show loading state
    const loadingState = getButtonState(variant, true);
    updateButtonState(button, loadingState, spinner);

    try {
      const result = await addToCart(variant.id);

      if (result) {
        // Show success state
        const successState = getButtonState(variant, false, false);
        button.textContent = CONFIG.BUTTON.SUCCESS_TEXT;
        button.setAttribute("aria-label", "Successfully added to cart");
        button.className = successState.className + " atc-button--success";
      }
    } catch (error) {
      debugLog("error", "Error in handleClick:", error);

      // Show error state
      const errorState = getButtonState(variant, false, true);
      updateButtonState(button, errorState, spinner);

      // Publish error event
      if (window.publish && window.PUB_SUB_EVENTS) {
        window.publish(window.PUB_SUB_EVENTS.cartError, {
          source: "atc-button",
          productVariantId: variant.id,
          errors: error.message,
        });
      }
    } finally {
      // Cleanup
      cleanupButton(button, spinner);

      // Measure performance
      if (window.CartPerformance) {
        window.CartPerformance.measureFromEvent("add:user-action", e);
      }
    }

    // Restore original state
    setTimeout(() => {
      restoreButtonState(button, originalState, spinner);
    }, CONFIG.BUTTON.DISABLE_DURATION);
  };
};

// ============================================================================
// MAIN LOGIC
// ============================================================================

/**
 * Setup product card
 * @param {Element} card - Product card element
 */
const setupProductCard = async (card) => {
  // Get product handle
  const link = $(CONFIG.SELECTORS.PRODUCT_LINK, card);
  const handle = extractHandle(link?.getAttribute("href"));

  if (!handle) {
    debugLog("warn", "Could not extract product handle from link");
    return;
  }

  // Get product data
  const product = await fetchProduct(handle);
  if (!product) {
    debugLog("warn", `Failed to fetch product data for handle: ${handle}`);
    return;
  }

  // Find available variant
  const variant =
    product.variants?.find((v) => isAvailable(v)) || product.variants?.[0];
  if (!variant) {
    debugLog("warn", `No variants found for product: ${handle}`);
    return;
  }

  // Log availability
  if (CONFIG.DEBUG.LOG_AVAILABILITY) {
    debugLog(
      "log",
      `Product ${handle}: variant ${variant.id} available: ${isAvailable(
        variant
      )}`
    );
  }

  // Find button container
  const container = $(CONFIG.SELECTORS.BUTTON_CONTAINER, card);
  if (!container) {
    debugLog("warn", `Button container not found for product: ${handle}`);
    return;
  }

  // Create and add button
  const button = createButton(variant);
  const handleClick = createClickHandler(variant, button);

  if (!button.disabled) {
    button.addEventListener("click", handleClick);
  }

  container.appendChild(button);
};

/**
 * Initialize application
 */
const init = () => {
  const cards = $$(CONFIG.SELECTORS.PRODUCT_CARDS(CONFIG.SECTION_ID));

  if (cards.length === 0) {
    debugLog(
      "warn",
      `No product cards found for section: ${CONFIG.SECTION_ID}`
    );
    return;
  }

  debugLog("log", `Setting up ${cards.length} product cards`);
  cards.forEach(setupProductCard);
};

// ============================================================================
// INITIALIZATION
// ============================================================================

// Start after DOM is loaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
