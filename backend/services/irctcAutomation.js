// services/irctcAutomation.js
const { chromium } = require('playwright');

class IRCTCAutomation {
  constructor() {
    this.browser = null;
    this.page = null;
    this.isLoggedIn = false;
  }


async initBrowser() {
  // avoid concurrent initialization
  if (this._initializing) {
    // wait for previous initialization to finish
    let tries = 0;
    while (this._initializing && tries++ < 50) await new Promise(r => setTimeout(r, 100));
    if (this.page) return;
  }

  if (!this.browser) {
    this._initializing = true;
    try {
      this.browser = await chromium.launch({
        headless: process.env.NODE_ENV === 'production',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      // guard: ensure browser launched
      if (!this.browser) throw new Error('chromium.launch returned falsy');

      // create context (wrap in try/catch)
      try {
        this.context = await this.browser.newContext({
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          viewport: { width: 1280, height: 800 }
        });
      } catch (ctxErr) {
        // cleanup and rethrow to get clearer error
        try { await this.browser.close(); } catch (e) {}
        this.browser = null;
        throw new Error(`newContext failed: ${ctxErr.message}`);
      }

      if (!this.context) {
        await this.browser.close().catch(()=>{});
        this.browser = null;
        throw new Error('newContext returned falsy');
      }

      this.page = await this.context.newPage();
      this.page.setDefaultTimeout(60000);

      // Helpful logs
      this.page.on('console', msg => console.log('PAGE LOG >', msg.text()));
      this.page.on('pageerror', err => console.error('PAGE ERROR >', err));
      this.page.on('requestfailed', req => console.warn('REQUEST FAILED >', req.url(), req.failure()));

      // Block heavy third-party resources (dev speedups)
      const blockedHosts = [
        'googletagmanager.com', 'google-analytics.com', 'pagead2.googlesyndication.com',
        'doubleclick.net', 'analytics.google.com', 'cdn.izooto.com', 'adgebra.co.in',
        'corover.ai', 'cloudflareinsights.com'
      ];
      await this.page.route('**/*', (route) => {
        const url = route.request().url();
        if (blockedHosts.some(h => url.includes(h))) {
          return route.abort();
        }
        return route.continue();
      });

    } finally {
      this._initializing = false;
    }
  }
}



async login(credentials) {
  await this.initBrowser();
  
  try {
    // Navigate to IRCTC login page
    await this.page.goto('https://www.irctc.co.in', {
      waitUntil: 'networkidle'
    });

    // Click login button
    await this.page.click('a[aria-label="Click here to Login in application"]');
    await this.page.waitForSelector('#loginForm');

    // Fill login credentials
    await this.page.fill('#userId', credentials.username);
    await this.page.fill('#pwd', credentials.password);

    // Handle captcha ------ you might need captcha solving service)
    await this.page.waitForSelector('#captcha', { timeout: 5000 });
    await this.page.fill('#captcha', await this.solveCaptcha());

    // Click login
    await this.page.click('.search_btn');
    
    // Wait for successful login
    await this.page.waitForSelector('.username_name', { timeout: 10000 });
    this.isLoggedIn = true;

    console.log('Successfully logged into IRCTC');
  } catch (error) {
    throw new Error(`Login failed: ${error.message}`);
  }
}

async _findFrameWithSelector(selectors = []) {
  // first check main page
  for (const sel of selectors) {
    if (await this.page.$(sel)) return this.page;
  }
  // then check frames
  for (const frame of this.page.frames()) {
    for (const sel of selectors) {
      try {
        if (await frame.$(sel)) return frame;
      } catch (e) { /* ignore cross-origin/frame errors */ }
    }
  }
  return null;
}


async closeOverlays() {
  // Try a set of likely overlay buttons (best-effort)
  const overlayTextButtons = [
    'button:has-text("OK")',
    'button:has-text("Ok")',
    'button:has-text("Close")',
    'button:has-text("Authenticate now")',
    'a:has-text("Authenticate now")',
    '.web-alert .ok', '.alert-popup button', '.modal-popup button', '.close'
  ];

  // Try clicking top-level overlays on page
  for (const s of overlayTextButtons) {
    try {
      const loc = this.page.locator(s).first();
      if (await loc.count() > 0) {
        await loc.click({ timeout: 2000 }).catch(()=>{});
      }
    } catch (e) { /* ignore */ }
  }

  // Also try to close any iframe-hosted modals (scan frames)
  for (const f of this.page.frames()) {
    try {
      const fLoc = f.locator('button:has-text("OK"), button:has-text("Close"), button:has-text("Authenticate now")');
      if (await fLoc.count() > 0) {
        await fLoc.first().click({ timeout: 2000 }).catch(()=>{});
      }
    } catch (e) { /* ignore */ }
  }

  // give time for DOM to settle
  await this.page.waitForTimeout(400);
}

async searchTrains(trainDetails) {
  if (!this.page) throw new Error('Browser not initialized. Call initBrowser() first.');

  try {
    console.log('Starting train search for:', trainDetails);

    // Configure page to handle network issues
    await this.page.setDefaultTimeout(30000);
    await this.page.setDefaultNavigationTimeout(60000);

    // Block unnecessary resources to improve loading
    await this.page.route('**/*', route => {
      const resourceType = route.request().resourceType();
      const url = route.request().url();
      
      // Block ads, analytics, and other non-essential resources
      if (
        resourceType === 'image' && (url.includes('ads') || url.includes('banner')) ||
        url.includes('googletagmanager') ||
        url.includes('googlesyndication') ||
        url.includes('doubleclick') ||
        url.includes('cloudflareinsights') ||
        url.includes('izooto') ||
        url.includes('adgebra') ||
        url.includes('go-mpulse') ||
        url.includes('corover') ||
        resourceType === 'font'
      ) {
        route.abort();
      } else {
        route.continue();
      }
    });

    // Step 1: Check if already logged in, if not, login first
    await this.ensureLoggedIn();

    // Step 2: Navigate to the train search page
    console.log('Navigating to IRCTC train search page...');
    try {
      await this.page.goto('https://www.irctc.co.in/nget/train-search', { 
        waitUntil: 'domcontentloaded', 
        timeout: 60000 
      });
    } catch (e) {
      console.warn('Navigation had some issues, but continuing:', e.message);
    }
    
    // Wait for page to stabilize
    await this.page.waitForTimeout(3000);

    // Enhanced modal/overlay removal function
    const forceRemoveOverlays = async () => {
      console.log('Aggressively removing all overlays and modals...');
      
      // Wait a bit for any dialogs to appear
      await this.page.waitForTimeout(2000);
      
      // Multiple attempts to remove overlays
      for (let attempt = 0; attempt < 5; attempt++) {
        console.log(`Overlay removal attempt ${attempt + 1}`);
        
        try {
          // Remove overlays via DOM manipulation first
          await this.page.evaluate(() => {
            // Remove specific IRCTC overlay classes
            const overlaySelectors = [
              '.ui-dialog-mask',
              '.ui-widget-overlay', 
              '.ui-dialog-visible',
              '.ui-dialog-mask-scrollblocker',
              '.ng-tns-c19-2',
              '.modal-backdrop',
              '.modal',
              '.popup',
              '[role="dialog"]',
              '.overlay',
              '[class*="dialog"]',
              '[class*="modal"]',
              '[class*="overlay"]',
              '[class*="mask"]'
            ];

            let removedCount = 0;
            overlaySelectors.forEach(selector => {
              const elements = document.querySelectorAll(selector);
              elements.forEach(el => {
                // Hide first
                if (el.style) {
                  el.style.display = 'none';
                  el.style.visibility = 'hidden';
                  el.style.opacity = '0';
                  el.style.zIndex = '-9999';
                }
                // Then remove
                try {
                  el.remove();
                  removedCount++;
                } catch (e) {}
              });
            });

            // Also remove any fixed positioned elements with high z-index
            const fixedElements = document.querySelectorAll('*');
            fixedElements.forEach(el => {
              const style = window.getComputedStyle(el);
              if (style.position === 'fixed' && parseInt(style.zIndex) > 1000) {
                el.style.display = 'none';
                el.remove();
                removedCount++;
              }
            });

            console.log(`Removed ${removedCount} overlay elements`);
            return removedCount;
          });

          // Try clicking close buttons
          const closeButtonSelectors = [
            'button[aria-label="Close"]',
            'button:has-text("×")',
            'button:has-text("✕")',
            'button:has-text("Close")',
            '.close',
            '.modal-close',
            '.ui-dialog-titlebar-close',
            '.dialog-close',
            '[data-dismiss="modal"]',
            'button.close'
          ];

          for (const selector of closeButtonSelectors) {
            try {
              const buttons = await this.page.locator(selector).all();
              for (const button of buttons) {
                if (await button.isVisible().catch(() => false)) {
                  await button.click({ timeout: 1000 }).catch(() => {});
                  console.log(`Clicked close button: ${selector}`);
                }
              }
            } catch (e) {}
          }

          // Press ESC key multiple times
          for (let i = 0; i < 3; i++) {
            await this.page.keyboard.press('Escape');
            await this.page.waitForTimeout(300);
          }

          // Check if overlays are still present
          const remainingOverlays = await this.page.evaluate(() => {
            const overlays = document.querySelectorAll('.ui-dialog-mask, .ui-widget-overlay, .modal-backdrop, [class*="overlay"]');
            return overlays.length;
          });

          console.log(`Remaining overlays after attempt ${attempt + 1}: ${remainingOverlays}`);
          
          if (remainingOverlays === 0) {
            console.log('All overlays removed successfully');
            break;
          }

          await this.page.waitForTimeout(1000);
        } catch (error) {
          console.log(`Overlay removal attempt ${attempt + 1} failed:`, error.message);
        }
      }

      // Final cleanup - make body scrollable and remove any remaining blocking elements
      await this.page.evaluate(() => {
        document.body.style.overflow = 'auto';
        document.body.classList.remove('modal-open');
        document.documentElement.style.overflow = 'auto';
        
        // Remove any remaining invisible blocking elements
        const allElements = document.querySelectorAll('*');
        allElements.forEach(el => {
          const style = window.getComputedStyle(el);
          if (style.position === 'fixed' && 
              (style.backgroundColor === 'rgba(0, 0, 0, 0.5)' || 
               style.backgroundColor === 'rgba(0, 0, 0, 0.4)' ||
               el.className.includes('mask') ||
               el.className.includes('overlay'))) {
            el.remove();
          }
        });
      });
    };

    // Execute overlay removal
    await forceRemoveOverlays();

    // Wait for the main form to be ready
    console.log('Waiting for main search form...');
    await this.page.waitForTimeout(5000);

    // Take debug screenshot after overlay removal
    await this.page.screenshot({ path: 'debug-after-overlay-removal.png', fullPage: true }).catch(() => {});

    // Enhanced input filling that works around any remaining overlays
    const forceInput = async (selector, value, fieldName) => {
      console.log(`Force filling ${fieldName} with selector: ${selector}`);
      
      try {
        // First, try to ensure the element is ready
        await this.page.waitForSelector(selector, { timeout: 10000 });
        
        // Get the actual input element (might be inside p-autocomplete)
        const inputElement = await this.page.evaluate((sel) => {
          let element = document.querySelector(sel);
          
          // If it's a p-autocomplete, find the input inside it
          if (element && element.tagName === 'P-AUTOCOMPLETE') {
            element = element.querySelector('input');
          }
          
          return element ? {
            tagName: element.tagName,
            type: element.type,
            id: element.id,
            className: element.className
          } : null;
        }, selector);

        console.log(`Found element for ${fieldName}:`, inputElement);

        // Force fill using multiple methods
        let filled = false;

        // Method 1: Direct DOM manipulation with focus
        try {
          await this.page.evaluate((sel, val) => {
            let element = document.querySelector(sel);
            if (element && element.tagName === 'P-AUTOCOMPLETE') {
              element = element.querySelector('input');
            }
            
            if (element) {
              // Remove any readonly or disabled attributes
              element.removeAttribute('readonly');
              element.removeAttribute('disabled');
              
              // Focus and fill
              element.focus();
              element.click();
              element.value = val;
              
              // Trigger all possible events
              element.dispatchEvent(new Event('focus', { bubbles: true }));
              element.dispatchEvent(new Event('click', { bubbles: true }));
              element.dispatchEvent(new Event('input', { bubbles: true }));
              element.dispatchEvent(new Event('change', { bubbles: true }));
              element.dispatchEvent(new Event('keyup', { bubbles: true }));
              element.dispatchEvent(new Event('blur', { bubbles: true }));
              
              console.log('DOM filled value into element');
              return true;
            }
            return false;
          }, selector, value);
          
          filled = true;
          console.log(`Successfully filled ${fieldName} using DOM manipulation`);
        } catch (error) {
          console.log(`DOM method failed for ${fieldName}:`, error.message);
        }

        // Method 2: Try Playwright locator as backup
        if (!filled) {
          try {
            const loc = this.page.locator(selector + ' input').first();
            await loc.waitFor({ state: 'attached', timeout: 5000 });
            
            await loc.evaluate((el, val) => {
              el.focus();
              el.value = val;
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            }, value);
            
            filled = true;
            console.log(`Successfully filled ${fieldName} using locator method`);
          } catch (error) {
            console.log(`Locator method failed for ${fieldName}:`, error.message);
          }
        }

        // Method 3: Force click through overlay and type
        if (!filled) {
          try {
            // Force click by disabling pointer events on overlays
            await this.page.evaluate(() => {
              const overlays = document.querySelectorAll('.ui-dialog-mask, .ui-widget-overlay, [class*="overlay"]');
              overlays.forEach(el => el.style.pointerEvents = 'none');
            });

            const loc = this.page.locator(selector).first();
            await loc.click({ force: true, timeout: 10000 });
            await loc.fill('');
            await loc.type(value, { delay: 100 });
            
            filled = true;
            console.log(`Successfully filled ${fieldName} using force click method`);
          } catch (error) {
            console.log(`Force click method failed for ${fieldName}:`, error.message);
          }
        }

        if (!filled) {
          throw new Error(`Failed to fill ${fieldName} with all methods`);
        }

        // Wait and handle autocomplete
        await this.page.waitForTimeout(1500);
        
        // Try to handle autocomplete dropdown
        try {
          await this.page.keyboard.press('ArrowDown');
          await this.page.waitForTimeout(500);
          await this.page.keyboard.press('Enter');
          await this.page.waitForTimeout(1000);
        } catch (e) {
          console.log('Autocomplete handling failed, continuing...');
        }

        return true;

      } catch (error) {
        console.log(`Force input failed for ${fieldName}:`, error.message);
        throw error;
      }
    };

    // Fill FROM station
    console.log('Filling FROM station...');
    await forceInput('#origin', trainDetails.from, 'FROM station');

    // Fill TO station  
    console.log('Filling TO station...');
    await forceInput('#destination', trainDetails.to, 'TO station');

    // Handle date if provided
    if (trainDetails.travelDate) {
      try {
        console.log('Setting travel date:', trainDetails.travelDate);
        const date = new Date(trainDetails.travelDate);
        const formattedDate = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
        
        await this.page.evaluate((dateStr) => {
          const dateInputs = document.querySelectorAll('input[type="text"]');
          for (const input of dateInputs) {
            if (input.value && input.value.includes('/')) {
              input.value = dateStr;
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.dispatchEvent(new Event('change', { bubbles: true }));
              console.log('Date updated to:', dateStr);
              break;
            }
          }
        }, formattedDate);
        
      } catch (error) {
        console.log('Date setting failed:', error.message);
      }
    }

    // Force click search button
    console.log('Clicking search button...');
    try {
      // First, make sure no overlays are blocking
      await this.page.evaluate(() => {
        const overlays = document.querySelectorAll('.ui-dialog-mask, .ui-widget-overlay, [class*="overlay"]');
        overlays.forEach(el => {
          el.style.display = 'none';
          el.style.pointerEvents = 'none';
        });
      });

      // Try multiple ways to submit the search
      let searchSubmitted = false;

      // Method 1: Direct button click via DOM
      try {
        await this.page.evaluate(() => {
          const searchBtn = document.querySelector('button.search_btn, button[type="submit"], button:contains("Search")');
          if (searchBtn) {
            searchBtn.click();
            return true;
          }
          return false;
        });
        searchSubmitted = true;
        console.log('Search submitted via DOM click');
      } catch (e) {}

      // Method 2: Form submission
      if (!searchSubmitted) {
        try {
          await this.page.evaluate(() => {
            const form = document.querySelector('form');
            if (form) {
              form.submit();
              return true;
            }
            return false;
          });
          searchSubmitted = true;
          console.log('Search submitted via form submission');
        } catch (e) {}
      }

      // Method 3: Enter key
      if (!searchSubmitted) {
        try {
          await this.page.keyboard.press('Enter');
          searchSubmitted = true;
          console.log('Search submitted via Enter key');
        } catch (e) {}
      }

      if (!searchSubmitted) {
        throw new Error('Could not submit search form');
      }

    } catch (error) {
      console.log('Search submission error:', error.message);
      throw error;
    }

    console.log('Waiting for search results...');
    
    // Wait for navigation or results
    try {
      await this.page.waitForLoadState('networkidle', { timeout: 30000 });
    } catch (e) {
      console.log('Network idle timeout, continuing...');
    }

    // Additional wait for results
    await this.page.waitForTimeout(5000);

    // Check current URL and content
    const currentUrl = this.page.url();
    console.log('Current URL after search:', currentUrl);

    // Check if we were redirected to login page (access denied)
    if (currentUrl.includes('loginHome.jsf') || currentUrl.includes('Access Denied')) {
      throw new Error('IRCTC requires login to search trains. Please ensure you are logged in before searching.');
    }

    // Take final screenshot
    await this.page.screenshot({ path: 'debug-after-search.png', fullPage: true }).catch(() => {});

    // Check for validation errors
    const validationError = await this.page.evaluate(() => {
      const errorElements = document.querySelectorAll('.error, .alert-danger, .validation-error, [class*="error"]');
      for (const el of errorElements) {
        if (el.textContent && el.textContent.trim()) {
          return el.textContent.trim();
        }
      }
      return null;
    });

    if (validationError) {
      console.log('Validation error found:', validationError);
      throw new Error(`Validation error: ${validationError}`);
    }

    // Extract train results
    console.log('Extracting train data...');
    const trains = await this.getAvailableTrains();
    
    console.log(`Found ${trains?.length || 0} trains`);
    return trains || [];

  } catch (error) {
    console.error('Train search failed:', error);
    await this.page.screenshot({ path: 'debug-final-error.png', fullPage: true }).catch(() => {});
    throw new Error(`Train search failed: ${error.message}`);
  }
}

async ensureLoggedIn() {
  console.log('Checking login status...');
  
  try {
    // Navigate to main IRCTC page first
    await this.page.goto('https://www.irctc.co.in/', { 
      waitUntil: 'domcontentloaded', 
      timeout: 60000 
    });
    
    await this.page.waitForTimeout(3000);

    // Check if already logged in by looking for user menu or logout button
    const isLoggedIn = await this.page.evaluate(() => {
      const logoutBtn = document.querySelector('[title="Logout"], .logout, [href*="logout"]');
      const userMenu = document.querySelector('.user-menu, .profile-menu, [class*="user"]');
      return !!(logoutBtn || userMenu);
    });

    if (isLoggedIn) {
      console.log('Already logged in');
      return true;
    }

    console.log('Not logged in, attempting to login...');

    // Click login button
    try {
      const loginBtn = this.page.locator('a:has-text("LOGIN"), button:has-text("LOGIN"), [href*="login"]').first();
      if (await loginBtn.count() > 0) {
        await loginBtn.click();
        await this.page.waitForTimeout(2000);
      }
    } catch (e) {
      console.log('Login button click failed:', e.message);
    }

    // You would need to add your credentials here
    // For now, we'll throw an error indicating manual login is required
    throw new Error('IRCTC login required. Please login manually first, then run the automation.');

  } catch (error) {
    console.log('Login check failed:', error.message);
    throw new Error('Please login to IRCTC manually before running train search automation.');
  }
}



  async selectTrain(trainDetails) {
    try {
      // Find the specific train
      const trainSelector = `tr:has-text("${trainDetails.trainNumber}")`;
      await this.page.waitForSelector(trainSelector);

      // Click on the available class
      await this.page.click(`${trainSelector} .link`);
      await this.page.waitForTimeout(2000);

    } catch (error) {
      throw new Error(`Train selection failed: ${error.message}`);
    }
  }

  async fillPassengerDetails(passengers) {
    try {
      await this.page.waitForSelector('.passenger-form');

      for (let i = 0; i < passengers.length; i++) {
        const passenger = passengers[i];
        
        // Fill passenger name
        await this.page.fill(`input[formcontrolname="passengerName${i}"]`, passenger.name);
        
        // Select age
        await this.page.fill(`input[formcontrolname="passengerAge${i}"]`, passenger.age.toString());
        
        // Select gender
        await this.page.click(`select[formcontrolname="passengerGender${i}"]`);
        await this.page.selectOption(`select[formcontrolname="passengerGender${i}"]`, passenger.gender);

        // Select berth preference if available
        if (passenger.berthPreference) {
          await this.page.click(`select[formcontrolname="passengerBerthChoice${i}"]`);
          await this.page.selectOption(`select[formcontrolname="passengerBerthChoice${i}"]`, passenger.berthPreference);
        }
      }

      // Fill mobile and email
      await this.page.fill('input[formcontrolname="mobileNumber"]', passengers[0].mobile);
      await this.page.fill('input[formcontrolname="email"]', passengers[0].email);

      console.log('Passenger details filled successfully');
    } catch (error) {
      throw new Error(`Failed to fill passenger details: ${error.message}`);
    }
  }

  async reviewBooking() {
    try {
      // Click continue to review
      await this.page.click('button:has-text("Continue")');
      await this.page.waitForSelector('.booking-summary');

      // Extract booking summary
      const summary = await this.page.evaluate(() => {
        return {
          totalAmount: document.querySelector('.total-amount')?.textContent,
          passengers: Array.from(document.querySelectorAll('.passenger-info')).map(p => ({
            name: p.querySelector('.passenger-name')?.textContent,
            seat: p.querySelector('.seat-number')?.textContent
          }))
        };
      });

      return summary;
    } catch (error) {
      throw new Error(`Booking review failed: ${error.message}`);
    }
  }

  async makePayment(paymentDetails) {
    try {
      // Click continue to payment
      await this.page.click('button:has-text("Continue")');
      await this.page.waitForSelector('.payment-options');

      // Select payment method (Credit/Debit Card)
      await this.page.click('input[value="CC/DC"]');
      await this.page.click('button:has-text("Make Payment")');

      // Wait for payment gateway
      await this.page.waitForSelector('.card-payment-form', { timeout: 10000 });

      // Fill card details
      await this.page.fill('input[name="cardNumber"]', paymentDetails.cardNumber);
      await this.page.fill('input[name="expiryMonth"]', paymentDetails.expiryMonth);
      await this.page.fill('input[name="expiryYear"]', paymentDetails.expiryYear);
      await this.page.fill('input[name="cvv"]', paymentDetails.cvv);
      await this.page.fill('input[name="cardHolderName"]', paymentDetails.cardHolderName);

      // Submit payment
      await this.page.click('button[type="submit"]');

      // Wait for payment confirmation
      await this.page.waitForSelector('.payment-success', { timeout: 30000 });

      // Extract PNR and amount
      const result = await this.page.evaluate(() => {
        return {
          success: true,
          pnr: document.querySelector('.pnr-number')?.textContent?.trim(),
          amount: document.querySelector('.paid-amount')?.textContent?.trim()
        };
      });

      return result;
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getAvailableTrains() {
    return await this.page.evaluate(() => {
      return Array.from(document.querySelectorAll('.train-result')).map(train => ({
        trainNumber: train.querySelector('.train-number')?.textContent,
        trainName: train.querySelector('.train-name')?.textContent,
        departure: train.querySelector('.departure-time')?.textContent,
        arrival: train.querySelector('.arrival-time')?.textContent,
        availability: train.querySelector('.availability')?.textContent
      }));
    });
  }

  async selectDate(dateString) {
    // Simplified date selection - in production
    const date = new Date(dateString);
    await this.page.click(`td[data-date="${date.getDate()}"]`);
  }

  async solveCaptcha() {
    // For now, return empty string or implement basic OCR
    return '';
  }


  async cleanup() {
  try {
    if (this.context) {
      await this.context.close();
      this.context = null;
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
    this.page = null;
    this.isLoggedIn = false;
  } catch (err) {
    console.error('Cleanup error:', err);
  }
}




}

module.exports = { IRCTCAutomation };
