let LATEST_CART = null;

async function addToCart(snippetId) {
  const parentSection = document.querySelector(`#s-${snippetId}`);
  const variantId = parentSection.querySelector(`#variantId`)?.value || undefined;
  const quantity = parseInt(parentSection.querySelector(`#quantity`)?.value) || 1;
  const inventory = parseInt(parentSection.querySelector(`#_inventory`)?.value) || null;
  const uploadedImageLink = parentSection.querySelector(`#yc-upload-link`)?.value || undefined;

  if (!variantId) {
    return notify(ADD_TO_CART_EXPECTED_ERRORS.select_variant, 'error');
  }

  if (quantity < 1) {
    return notify(ADD_TO_CART_EXPECTED_ERRORS.quantity_smaller_than_zero, 'error');
  }

  if (inventory === 0) {
    return notify(ADD_TO_CART_EXPECTED_ERRORS.empty_inventory, 'error');
  }

  try {
    requestAnimationFrame(() => {
      load('#loading__cart');
    });

    const response = await youcanjs.cart.addItem({
      productVariantId: variantId,
      attachedImage: uploadedImageLink,
      quantity,
    });

    if (response.error) throw new Error(response.error);

    await updateCartDrawer();

    stopLoad('#loading__cart');

    const selectedVariant = response.items.find((variant) => variant.productVariant.id === variantId);

    window.Dotshop.pixels.publish('add-to-cart', selectedVariant);

    const checkoutPageUrl = response.one_page_checkout === true ? response.all_in_one_checkout_url : response.checkout_info_url;

    if (IS_CART_SKIPED) {
      window.location.href = checkoutPageUrl;
      window.Dotshop.pixels.publish('initiate-checkout', selectedVariant);

      return;
    }

    notify(CART_DRAWER_TRANSLATION.product_added, 'success');
    toggleCartDrawer();
  } catch (err) {
    stopLoad('#loading__cart');
    notify(err.message, 'error');
  }
}

async function addBundleToCart(snippetId) {
  const parentSection = document.querySelector(`#s-${snippetId}`);
  const bundleId = parentSection.querySelector('[data-bundle] input[type="checkbox"]:checked')?.value;
  const quantity = 1;

  if (!bundleId) {
    return notify(ADD_TO_CART_EXPECTED_ERRORS.select_bundle, 'warning');
  }

  const cartItems = Array.isArray(LATEST_CART?.items) ? LATEST_CART.items : [];
  const isBundleAlreadyInCart = cartItems.some(
    (item) => item.extra_fields?.is_bundle_item && item.extra_fields?.bundle_id === bundleId,
  );

  if (isBundleAlreadyInCart) {
    return notify(ADD_TO_CART_EXPECTED_ERRORS.bundle_already_added, 'warning');
  }

  try {
    requestAnimationFrame(() => {
      load('#loading__bundle-cart');
    });

    const response = await youcanjs.cart.addItem({ bundleId, isBundle: true, quantity });

    if (response.error) throw new Error(response.error);

    await updateCartDrawer();

    stopLoad('#loading__bundle-cart');

    notify(CART_DRAWER_TRANSLATION.bundle_added, 'success');
    toggleCartDrawer();
  } catch (err) {
    stopLoad('#loading__bundle-cart');
    notify(err.message, 'error');
  }
}

async function attachRemoveItemListeners() {
  document.querySelectorAll('.remove-item-btn').forEach((btn) =>
    btn.addEventListener('click', async (event) => {
      const cartItemId = event.target.getAttribute('data-cart-item-id');
      const productVariantId = event.target.getAttribute('data-product-variant-id');

      if (cartItemId && productVariantId) {
        await removeCartItem(cartItemId, productVariantId);
      }
    }),
  );
}

function attachBundleRemoveListeners() {
  document.querySelectorAll('.remove-bundle-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const itemIds = (btn.getAttribute('data-bundle-item-ids') || '').split(',').map((s) => s.trim()).filter(Boolean);
      const variantIds = (btn.getAttribute('data-bundle-variant-ids') || '').split(',').map((s) => s.trim()).filter(Boolean);

      if (!itemIds.length) return;

      const spinner = btn.querySelector('.spinner');
      const removeText = btn.querySelector('.remove-text');
      btn.disabled = true;
      spinner?.classList.remove('hidden');
      removeText?.classList.add('hidden');

      try {
        for (let i = 0; i < itemIds.length; i++) {
          await youcanjs.cart.removeItem({ cartItemId: itemIds[i], productVariantId: variantIds[i] });
        }

        await updateCartDrawer();
      } catch (error) {
        btn.disabled = false;
        spinner?.classList.add('hidden');
        removeText?.classList.remove('hidden');
        notify(error.message, 'error');
      }
    });
  });
}

async function removeCartItem(cartItemId, productVariantId) {
  const spinner = document.querySelector(`[data-spinner-id="${cartItemId}"]`);

  try {
    showSpinner(spinner);

    await youcanjs.cart.removeItem({
      cartItemId,
      productVariantId,
    });
  } catch (error) {
    notify(error.message, 'error');
  } finally {
    hideSpinner(spinner);
    await updateCartDrawer();
  }
}

async function updateCartItem(cartItemId, productVariantId, quantity) {
  const footerSpinner = document.querySelector('.footer-spinner');
  const cartQuantityBtns = document.querySelectorAll('.cart-quantity-btn');
  const input = document.querySelector(`#quantity-${cartItemId}`);

  showSpinner(footerSpinner);

  // Disable the increase and decrease buttons
  cartQuantityBtns.forEach((btn) => btn.setAttribute('disabled', true));
  try {
    await youcanjs.cart.updateItem({
      cartItemId,
      productVariantId,
      quantity,
    });
    await updateCartDrawer();

    input.value = quantity;
  } catch (error) {
    notify(error.message, 'error');
  } finally {
    hideSpinner(footerSpinner);
    cartQuantityBtns.forEach((btn) => btn.removeAttribute('disabled'));
  }
}

function increaseCartQuantity(cartItemId, productVariantId) {
  updateCartQuantity(cartItemId, productVariantId, 1);
}

function decreaseCartQuantity(cartItemId, productVariantId) {
  updateCartQuantity(cartItemId, productVariantId, -1);
}

function updateCartQuantity(cartItemId, productVariantId, delta) {
  const input = document.querySelector(`#quantity-${cartItemId}`);

  if (input) {
    const newQuantity = parseInt(input.value) + delta;

    if (newQuantity >= 1) {
      updateCartItem(cartItemId, productVariantId, newQuantity);
    }
  }
}

function cartTemplate(item) {
  // Loop through variations
  const variationsArray = [];
  for (const key in item.productVariant.variations) {
    if (item.productVariant.variations.hasOwnProperty(key)) {
      variationsArray.push(`${key}: ${item.productVariant.variations[key]}`);
    }
  }
  const variationsString = variationsArray.join('<br/>');
  const variationsCheck = variationsString === 'default: default' ? '' : variationsString;
  const variantInventory = item.productVariant.product.track_inventory ? item.productVariant.inventory : null;

  const imageUrl = getItemImage(item.productVariant);

  return `
    <li class="cart-item">
      <div class="item-body">
      <div class="right-items">
        ${imageUrl && `<img class="${imageUrl === defaultImage ? 'yc-image-placeholder' : ''}" src="${imageUrl}" alt="${item.productVariant.product.name}" />`}
        <div class="item-details">
          <p class="product-name">${item.productVariant.product.name}</p>
          <div class="variants">
            ${variationsCheck}
          </div>
          <div class="product-price">
          ${item.productVariant.compare_at_price ? `<span class="compare-price">${item.productVariant.compare_at_price}</span>` : ''}
            <div class="currency-wrapper">
              <span class="price">${item.productVariant.price}</span>
            </div>
          </div>
          </div>
        </div>
        <div class="left-items">
          <button class="remove-item-btn" aria-label="remove item">
          <ion-icon data-cart-item-id="${item.id}" data-product-variant-id="${item.productVariant.id}" name="close-outline"></ion-icon>
          </button>
          <div class="spinner" data-spinner-id="${item.id}" style="display: none;"></div>
          <div class="quantity-control">
            <button class="decrease-btn cart-quantity-btn" onclick="decreaseCartQuantity('${item.id}', '${item.productVariant.id}')" aria-label="decrement"><ion-icon name="remove-outline"></ion-icon></button>
            <input type="number" id="quantity-${item.id}" value="${item.quantity}" min="1" onchange="updateCartItem('${item.id}', '${item.productVariant.id}', this.value)" oninput="restrictInputValue(event.target, ${variantInventory})">
            <button class="increase-btn cart-quantity-btn" onclick="increaseCartQuantity('${item.id}', '${item.productVariant.id}')" aria-label="increment"><ion-icon name="add-outline"></ion-icon></button>
          </div>
        </div>
      </div>
    </li>
  `;
}

async function updateCartDrawer() {
  const cartDrawerContent = document.querySelector('.cart-drawer__content');

  try {
    const cartData = await youcanjs.cart.fetch();
    LATEST_CART = cartData;
    updateCartCount(cartData.count);

    document.querySelector('.cart-drawer__close').addEventListener('click', toggleCartDrawer);

    if (!cartDrawerContent) {
      console.error('Cart drawer content not found');
      return;
    }

    // Clear existing content
    cartDrawerContent.innerHTML = '';

    const headerContainer = `
      <div class="header">
        <h2 class="cart">${CART_DRAWER_TRANSLATION.cartName}<span> ${cartData.count} ${CART_DRAWER_TRANSLATION.itemsCount}</span></h2>
      </div>
    `;

    cartDrawerContent.innerHTML += headerContainer;

    // Partition items into regular and bundle groups via extra_fields
    const items = Array.isArray(cartData.items) ? cartData.items : [];
    const bundleMap = new Map();
    const regularItems = [];

    items.forEach((item) => {
      const extra = item.extra_fields;
      if (extra?.is_bundle_item) {
        if (!bundleMap.has(extra.bundle_id)) {
          bundleMap.set(extra.bundle_id, { id: extra.bundle_id, title: extra.bundle_title, items: [] });
        }
        bundleMap.get(extra.bundle_id).items.push(item);
      } else {
        regularItems.push(item);
      }
    });

    const cartBundles = [...bundleMap.values()];

    if (regularItems.length > 0 || cartBundles.length > 0) {
      const products = document.createElement('ul');

      for (const item of regularItems) {
        item.price = formatCurrency(item.price, CURRENCY_CODE, CUSTOMER_LOCALE);
        item.productVariant.price = formatCurrency(item.productVariant.price, CURRENCY_CODE, CUSTOMER_LOCALE);

        if (item.productVariant.compare_at_price) {
          item.productVariant.compare_at_price = formatCurrency(item.productVariant.compare_at_price, CURRENCY_CODE, CUSTOMER_LOCALE);
        }

        products.innerHTML += cartTemplate(item);
      }

      cartDrawerContent.appendChild(products);

      cartBundles.forEach((bundle) => {
        cartDrawerContent.appendChild(createBundleGroup(bundle));
      });

      // Attach event listeners to the newly added remove buttons
      await attachRemoveItemListeners();
      attachBundleRemoveListeners();
    } else {
      const p = document.createElement('p');
      p.classList.add('empty-cart');
      p.textContent = CART_DRAWER_TRANSLATION.emptyCart;
      cartDrawerContent.appendChild(p);
    }

    cartData.sub_total = formatCurrency(cartData.sub_total, CURRENCY_CODE, CUSTOMER_LOCALE);

    const footerContainerHTML = `
      <div class="footer">
        <div class="price-wrapper">
          <span class="total-price">${CART_DRAWER_TRANSLATION.totalAmount}</span>
          <div class="currency-wrapper">
            <span class="currency-value">${cartData.sub_total}</span>
          </div>
          <span class="spinner footer-spinner" style="display: none;"></span>
        </div>
        <a href='${location.origin}/cart' class="yc-btn">${CART_DRAWER_TRANSLATION.checkoutPayment}</a>
        <a href='${location.origin}' class="cart-action">${CART_DRAWER_TRANSLATION.continueShopping}</a>
      </div>
  `;

    // Create a DOM element for the footer container
    const footerContainer = document.createElement('div');
    footerContainer.innerHTML = footerContainerHTML;

    // Append the footer container to the cart drawer content
    cartDrawerContent.appendChild(footerContainer);
  } catch (error) {
    notify(error.message, 'error');
  }
}

function createBundleGroup(bundle) {
  const groupTemplate = document.getElementById('cart-drawer-bundle-group');
  const itemTemplate = document.getElementById('cart-drawer-bundle-item');
  const group = groupTemplate.content.cloneNode(true);

  group.querySelector('[ui-slot="title"]').textContent = bundle.title;

  const total = bundle.items.reduce((sum, i) => sum + ((i.extra_fields?.bundle_product_price ?? i.price) * i.quantity), 0);
  group.querySelector('[ui-slot="total"]').textContent = formatCurrency(total, CURRENCY_CODE, CUSTOMER_LOCALE);

  const removeBtn = group.querySelector('[ui-slot="remove"]');
  removeBtn.setAttribute('data-bundle-item-ids', bundle.items.map((i) => i.id).join(','));
  removeBtn.setAttribute('data-bundle-variant-ids', bundle.items.map((i) => i.productVariant?.id ?? '').join(','));

  const list = group.querySelector('[ui-slot="items"]');
  bundle.items.forEach((item) => list.appendChild(createBundleItem(itemTemplate, item)));

  return group;
}

function getItemImage(variant) {
  const url = variant?.image?.url ?? variant?.product?.thumbnail;

  return !url || url.includes('/images/product-default') ? defaultImage : url;
}

function createBundleItem(itemTemplate, item) {
  const el = itemTemplate.content.cloneNode(true);

  const image = el.querySelector('[ui-slot="image"]');
  image.src = getItemImage(item.productVariant);
  image.classList.toggle('yc-image-placeholder', image.src === defaultImage);
  image.alt = item.productVariant?.product?.name ?? '';

  const name = el.querySelector('[ui-slot="name"]');
  name.textContent = item.productVariant?.product?.name ?? '';
  if (item.productVariant?.product?.url) name.href = item.productVariant.product.url;

  const variantsEl = el.querySelector('[ui-slot="variants"]');
  const variations = item.productVariant?.variations || {};
  const entries = Object.entries(variations).filter(([key]) => key !== 'default');
  if (entries.length) {
    variantsEl.innerHTML = entries.map(([key, value]) => `<span>${key}: ${value}</span>`).join('');
    variantsEl.removeAttribute('hidden');
  } else {
    variantsEl.setAttribute('hidden', '');
  }

  const unitPrice = item.extra_fields?.bundle_product_price ?? item.price;
  const subtotal = unitPrice * item.quantity;
  const freeEl = el.querySelector('[ui-slot="free"]');
  const priceEl = el.querySelector('[ui-slot="price"]');

  if (subtotal === 0) {
    freeEl.removeAttribute('hidden');
    priceEl.setAttribute('hidden', '');
  } else {
    priceEl.textContent = formatCurrency(subtotal, CURRENCY_CODE, CUSTOMER_LOCALE);
    priceEl.removeAttribute('hidden');
    freeEl.setAttribute('hidden', '');
  }

  return el;
}

function updateCartCount(delta, relative = false) {
  const cartBadge = document.querySelector('#cart-items-badge');
  if (cartBadge) {
    const updatedCount = relative ? Number(cartBadge.innerHTML) + delta : delta;
    cartBadge.innerHTML = updatedCount;
  }
}

function showSpinner(spinnerElement) {
  const spinnerAction = spinnerElement.previousElementSibling;
  toggleVisibility(spinnerAction, spinnerElement);
}

function hideSpinner(spinnerElement) {
  const spinnerAction = spinnerElement.previousElementSibling;
  toggleVisibility(spinnerElement, spinnerAction);
}

function toggleVisibility(hiddenElement, visibleElement = null) {
  if (hiddenElement) {
    hiddenElement.style.display = hiddenElement.style.display === 'none' ? 'block' : 'none';
  }

  if (visibleElement) {
    visibleElement.style.display = visibleElement.style.display === 'none' ? 'block' : 'none';
  }
}

function toggleCartDrawer() {
  const cartDrawer = document.querySelector('.cart-drawer');

  if (!cartDrawer) {
    console.error('Cart drawer not found');
    return;
  }

  document.body.style.overflow = cartDrawer.classList.contains('open') ? 'auto' : 'hidden';

  cartDrawer.classList.toggle('open');
  document.querySelector('.cart-overlay').classList.toggle('open');
}

function attachEventListeners() {
  const navbarCartIcon = document.querySelector('#navbar-cart-icon');
  const cartDrawerClose = document.querySelector('.cart-drawer__close');
  const cartOverlay = document.querySelector('.cart-overlay');

  if (navbarCartIcon) {
    navbarCartIcon.addEventListener('click', toggleCartDrawer);
  }

  if (cartDrawerClose) {
    cartDrawerClose.addEventListener('click', toggleCartDrawer);
  }

  if (cartOverlay) {
    cartOverlay.addEventListener('click', toggleCartDrawer);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  attachEventListeners();
  await updateCartDrawer();
});

/**
 * Remove the click event from the cart icon if the user is inside the cart page
 */
function preventCartDrawerOpening(templateName) {
  if (templateName !== 'cart') {
    return;
  }

  const cartDrawerIcon = document.querySelector('#navbar-cart-icon');

  cartDrawerIcon.removeEventListener('click', toggleCartDrawer);
  window.location.reload();
}

async function directAddToCart(productId) {
  try {
    const response = await youcanjs.cart.addItem({
      productVariantId: productId,
      quantity: 1,
    });

    if (response.error) throw new Error(response.error);

    await updateCartDrawer();

    notify(CART_DRAWER_TRANSLATION.product_added, 'success');
    toggleCartDrawer();
  } catch (err) {
    notify(err.message, 'error');
  } finally {
    stopLoad('#loading__cart');
  }
}
