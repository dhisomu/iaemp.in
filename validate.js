// Checks for the membership and contact forms. Load before forms.js.
// These run in the browser only: they catch typing mistakes, they do not verify identity or payment.
(() => {
    // State or union territory -> first two digits of its PIN codes
    const STATES = {
        'Andaman and Nicobar Islands': '74', 'Andhra Pradesh': '50 51 52 53', 'Arunachal Pradesh': '79',
        'Assam': '78', 'Bihar': '80 81 82 83 84 85', 'Chandigarh': '14 16', 'Chhattisgarh': '49',
        'Dadra and Nagar Haveli and Daman and Diu': '36 39', 'Delhi': '11', 'Goa': '40', 'Gujarat': '36 37 38 39',
        'Haryana': '12 13', 'Himachal Pradesh': '17', 'Jammu and Kashmir': '18 19', 'Jharkhand': '81 82 83',
        'Karnataka': '56 57 58 59', 'Kerala': '67 68 69', 'Ladakh': '19', 'Lakshadweep': '68',
        'Madhya Pradesh': '45 46 47 48', 'Maharashtra': '40 41 42 43 44', 'Manipur': '79', 'Meghalaya': '78 79',
        'Mizoram': '79', 'Nagaland': '79', 'Odisha': '75 76 77', 'Puducherry': '53 60 67', 'Punjab': '14 15 16',
        'Rajasthan': '30 31 32 33 34', 'Sikkim': '73', 'Tamil Nadu': '60 61 62 63 64', 'Telangana': '50',
        'Tripura': '79', 'Uttar Pradesh': '20 21 22 23 24 25 26 27 28', 'Uttarakhand': '24 26',
        'West Bengal': '70 71 72 73 74'
    };
    const OUTSIDE = 'Outside India';

    const pad = n => String(n).padStart(2, '0');
    const isoDate = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const yearsAgo = years => {
        const d = new Date();
        d.setFullYear(d.getFullYear() - years);
        return isoDate(d);
    };

    const addressFields = (textarea, kind) => {
        const name = textarea.name;
        textarea.placeholder = kind === 'college' ? 'College name, street and area'
            : 'Door / flat number, street and area';
        textarea.rows = 3;
        const options = Object.keys(STATES).concat(OUTSIDE)
            .map(state => '<option>' + state + '</option>').join('');
        const block = document.createElement('div');
        block.className = 'address-parts';
        block.innerHTML =
            '<div class="input-group"><label>State / UT</label><select name="' + name + 'State" required>'
            + '<option value="">Select state</option>' + options + '</select></div>'
            + '<div class="input-group"><label>City / District</label><input name="' + name + 'City" type="text" required></div>'
            + '<div class="input-group"><label>PIN code</label><input name="' + name + 'Pin" type="text" inputmode="numeric" maxlength="10" placeholder="6 digits" required></div>';
        textarea.closest('.input-group').appendChild(block);
    };

    const NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
    const EMAIL = /^[A-Za-z0-9._%+-]+@([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
    const NAME_FIELDS = ['surname', 'firstName', 'middleName', 'lastName', 'fatherName', 'contactName',
        'nominee1', 'nominee2', 'referenceName'];
    const TYPOS = {
        'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com',
        'gamil.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com',
        'outlok.com': 'outlook.com', 'rediffmai.com': 'rediffmail.com'
    };

    // Returns an error message, or '' when the value is acceptable.
    const problem = (form, el) => {
        const value = el.value.trim();
        const name = el.name;
        if (el.type === 'checkbox') return el.required && !el.checked ? 'Please tick this box to continue.' : '';
        if (el.type === 'date' && el.validity.badInput) return 'Enter a complete, real date.';
        if (!value) return el.required ? 'This field is required.' : '';

        if (NAME_FIELDS.includes(name) && !NAME.test(value)) return 'Use letters, spaces and . \' - only.';
        if (el.type === 'email' && (!EMAIL.test(value) || value.includes('..'))) {
            return 'Enter a full email address, such as name@example.com.';
        }
        if (name === 'mobile') {
            const digits = value.replace(/[\s()-]/g, '');
            const indian = /^(\+91|91|0)?[6-9]\d{9}$/.test(digits);
            const foreign = /^\+(?!91)\d{8,15}$/.test(digits);
            if (!indian && !foreign) {
                return 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9. Outside India, start with + and the country code.';
            }
            if (/(\d)\1{9}$/.test(digits)) return 'This does not look like a real number.';
        }
        if (name.endsWith('Pin')) {
            const state = form.elements[name.replace(/Pin$/, 'State')].value;
            if (state === OUTSIDE) return /^[A-Za-z0-9 -]{3,10}$/.test(value) ? '' : 'Enter a valid postal code.';
            if (!/^[1-9]\d{2} ?\d{3}$/.test(value)) return 'A PIN code has 6 digits and does not start with 0.';
            if (state && !STATES[state].split(' ').includes(value.slice(0, 2))) {
                return 'This PIN code does not belong to ' + state + '. Check the PIN and the state.';
            }
        }
        if (el.type === 'date') {
            if (name === 'dob') {
                if (value > el.max) return 'You must be at least ' + el.dataset.minAge + ' years old.';
                if (value < el.min) return 'Check the year of birth.';
            } else if (value > el.max) {
                return 'The payment date cannot be in the future.';
            } else if (value < el.min) {
                return 'Check the payment date.';
            }
        }
        if (name === 'paymentRef') {
            const cheque = form.elements.paymentMode.value === 'cheque';
            if (cheque && !/^\d{6}$/.test(value)) return 'A cheque or DD number has 6 digits.';
            if (!cheque && !/^[A-Za-z0-9]{8,35}$/.test(value)) {
                return 'Enter the transaction ID or UTR as shown by your bank: 8 to 35 letters and numbers.';
            }
        }
        return '';
    };

    const show = (el, message, hint) => {
        const group = el.closest('.input-group');
        const holder = el.type === 'checkbox' ? group : el.parentElement;
        let note = el.dataset.note && document.getElementById(el.dataset.note);
        if (!note) {
            note = document.createElement('small');
            note.id = el.dataset.note = 'note-' + Math.random().toString(36).slice(2, 8);
            holder.appendChild(note);
        }
        note.className = message ? 'field-error' : 'field-hint';
        note.textContent = message || hint || '';
        el.setAttribute('aria-invalid', message ? 'true' : 'false');
        if (message || hint) el.setAttribute('aria-describedby', note.id);
        else el.removeAttribute('aria-describedby');
    };

    const check = (form, el, visible) => {
        if (!el.name || el.readOnly || el.type === 'submit') return;
        // The bank field is hidden for UPI payments
        if (el.name === 'bank') el.required = form.elements.paymentMode.value === 'cheque';
        const message = problem(form, el);
        el.setCustomValidity(message);
        if (!visible) return;
        const domain = el.type === 'email' ? el.value.trim().split('@')[1] : '';
        const fix = domain && TYPOS[domain.toLowerCase()];
        show(el, message, fix ? 'Did you mean @' + fix + '?' : '');
    };

    document.querySelectorAll('form[data-form]').forEach(form => {
        ['homeAddress', 'officeAddress', 'businessAddress'].forEach(name => {
            const textarea = form.elements[name];
            const college = form.dataset.form === 'student' && name === 'businessAddress';
            if (textarea) addressFields(textarea, college ? 'college' : '');
        });

        const today = isoDate(new Date());
        const { dob, paymentDate, mobile, website } = form.elements;
        if (dob) {
            dob.dataset.minAge = form.dataset.form === 'student' ? 15 : 18;
            dob.max = yearsAgo(dob.dataset.minAge);
            dob.min = yearsAgo(100);
        }
        if (paymentDate) {
            paymentDate.max = today;
            paymentDate.min = yearsAgo(1);
        }
        if (mobile) {
            mobile.placeholder = '10-digit mobile number';
            mobile.autocomplete = 'tel';
            mobile.maxLength = 18;
        }
        // Accept "www.example.com" by adding the https:// that the browser expects
        if (website) website.addEventListener('change', () => {
            const value = website.value.trim();
            if (value && !/^https?:\/\//i.test(value)) website.value = 'https://' + value;
        });

        const all = () => Array.from(form.elements);
        const shown = el => el.getAttribute('aria-invalid') !== null;

        form.addEventListener('input', event => check(form, event.target, shown(event.target)));
        form.addEventListener('change', event => {
            check(form, event.target, true);
            // Fields whose rule depends on another field
            const name = event.target.name || '';
            const other = name.endsWith('State') ? form.elements[name.replace(/State$/, 'Pin')]
                : name === 'paymentMode' ? form.elements.paymentRef : null;
            if (other) check(form, other, shown(other));
            if (name === 'paymentMode') check(form, form.elements.bank, false);
        });
        form.addEventListener('focusout', event => {
            if (event.target.value) check(form, event.target, true);
        });

        // Runs before the browser's own validation, so custom messages are up to date
        form.querySelector('[type="submit"]').addEventListener('click', () => {
            all().forEach(el => check(form, el, false));
        });
        let focused = false;
        form.addEventListener('invalid', event => {
            event.preventDefault();
            const el = event.target;
            show(el, el.validationMessage);
            if (!focused) {
                focused = true;
                el.focus();
                el.scrollIntoView({ block: 'center' });
                setTimeout(() => { focused = false; });
            }
        }, true);

        form.addEventListener('reset', () => setTimeout(() => {
            all().forEach(el => {
                if (el.setCustomValidity) el.setCustomValidity('');
                el.removeAttribute('aria-invalid');
                el.removeAttribute('aria-describedby');
            });
            form.querySelectorAll('.field-error, .field-hint').forEach(note => { note.textContent = ''; });
        }));

        all().forEach(el => check(form, el, false));
    });
})();
