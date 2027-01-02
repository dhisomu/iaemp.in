// Sends the site's forms to Google Forms. The forms were created with Apps Script;
// if a question is deleted or re-created in Google Forms, its entry ID changes here too.
(() => {
    const FORMS = {
        individual: {
            id: '1FAIpQLSdJ51vXuir5T4kgJPkx6XndViEsztoXE-qNhBBZBC1XEi1CHA',
            fields: {
                surname: 2012846153, firstName: 876228049, middleName: 1175006673, fatherName: 1691396472,
                dob: 1042073877, mobile: 1485328572, email: 724780683, mailing: 1470228280,
                homeAddress: 1365418037, businessAddress: 436003395, specialisation: 1411724274,
                education: 625484112, employment: 692642913, referenceName: 673157607,
                referenceRelation: 1715412590, amount: 1809176892, paymentDate: 775122298,
                paymentMode: 1967177065, paymentRef: 1606346795, bank: 424716365, declaration: 1273585613
            }
        },
        student: {
            id: '1FAIpQLSe26MUpO7bKt52vNdagTvm4DKNh55hh67i3rODxthLIngPb3w',
            fields: {
                surname: 973986915, firstName: 1046913266, middleName: 1808174927, fatherName: 540188063,
                dob: 702351001, mobile: 2046692063, email: 1863758898, mailing: 1497182682,
                homeAddress: 1986024875, businessAddress: 1206570888, specialisation: 183872734,
                education: 154251101, interests: 762814, motivation: 792556358, referenceName: 793512159,
                referenceRelation: 392530011, amount: 1994857118, paymentDate: 1783466178,
                paymentMode: 939143600, paymentRef: 755612501, bank: 1857339184, declaration: 831144359
            }
        },
        organisation: {
            id: '1FAIpQLSfekSgXIwc0yBFcMA9tH_-LSIwkaXURyILUiSTlWpSJs8Kymg',
            fields: {
                orgName: 1891691413, orgType: 1648912294, website: 86141572, business: 1069067703,
                officeAddress: 53820988, contactName: 1886147936, designation: 210792179,
                mobile: 338754441, email: 1459200087, nominee1: 190795519, nominee2: 1357726380,
                amount: 1966217235, paymentDate: 22311432, paymentMode: 1296989212,
                paymentRef: 1815516478, bank: 921544204, declaration: 153454856
            }
        },
        contact: {
            id: '1FAIpQLSd41opZUfwf-ihYsMD10zR5n0pP4l-hwt6ABGIan_ZcbL0tvA',
            fields: {
                firstName: 900273104, lastName: 953691774, email: 2064747547,
                topic: 2066498340, message: 1030634387
            }
        }
    };

    // One line per record, e.g. "B.Tech | Anna University | Chennai | 2001-2005"
    const records = (form, selector) =>
        Array.from(form.querySelectorAll(selector + ' > .form-grid-4'))
            .map(row => Array.from(row.querySelectorAll('input'), input => input.value.trim()))
            .filter(values => values.some(Boolean))
            .map(values => values.map(value => value || '-').join(' | '))
            .join('\n');

    const collect = form => {
        const data = {};
        Array.from(form.elements).forEach(el => {
            if (!el.name || (el.type === 'checkbox' && !el.checked)) return;
            const value = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value.trim();
            data[el.name] = data[el.name] ? data[el.name] + ', ' + value : value;
        });
        ['homeAddress', 'officeAddress', 'businessAddress'].forEach(key => {
            if (!data[key + 'State']) return;
            data[key] += '\n' + data[key + 'City'] + ', ' + data[key + 'State'] + ' - ' + data[key + 'Pin'];
        });
        data.education = records(form, '#education-fields');
        data.employment = records(form, '#employment-fields');
        // The bank field is hidden for UPI; don't send what was typed before switching.
        const mode = form.querySelector('[name="paymentMode"]');
        if (mode && mode.value !== 'cheque') delete data.bank;
        return data;
    };

    document.querySelectorAll('form[data-form]').forEach(form => {
        const config = FORMS[form.dataset.form];
        const button = form.querySelector('[type="submit"]');
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
        status.style.textAlign = 'center';
        form.appendChild(status);

        form.addEventListener('submit', async event => {
            event.preventDefault();
            const data = collect(form);
            const body = new URLSearchParams();
            Object.entries(config.fields).forEach(([key, entry]) => {
                if (data[key]) body.append('entry.' + entry, data[key]);
            });

            button.disabled = true;
            status.style.color = 'var(--text-muted)';
            status.textContent = 'Sending...';
            try {
                // Google does not allow the reply to be read (no-cors), so only
                // network failures can be detected here.
                await fetch('https://docs.google.com/forms/d/e/' + config.id + '/formResponse',
                    { method: 'POST', mode: 'no-cors', body });
                form.reset();
                const mode = form.querySelector('[name="paymentMode"]');
                if (mode) mode.dispatchEvent(new Event('change'));
                status.style.color = 'var(--primary)';
                status.textContent = 'Thank you, your details have been sent. If you do not hear from us, email '
                    + (form.dataset.form === 'contact' ? 'iaempodisha@gmail.com.' : 'membership@iaemp.in.');
            } catch (error) {
                status.style.color = '#ef4444';
                status.textContent = 'Could not send. Check your connection and try again. Your entries are still here.';
            } finally {
                button.disabled = false;
            }
        });
    });
})();
