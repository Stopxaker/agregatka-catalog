// Shared at build time and inline before analytics has access to the page.
module.exports=function sensitive(value) {
    const q = String(value).normalize('NFKC').toUpperCase();
    if (/(?:^|[^A-Z0-9])[A-Z0-9]{0,8}[A-Z][A-Z0-9]{0,8}\d{6,9}(?:$|[^A-Z0-9])/.test(q)) return true;
    if (/@|%40|(?:^|[^A-Z0-9])[A-Z0-9]{2,9}[\s\u2010-\u2015-]+\d{6,9}(?!\d)/.test(q)) return true;
    const flat = q.toUpperCase().replace(/[\s()+.\u2010-\u2015-]/g, '');
    return /[A-HJ-NPR-Z0-9]{13}\d{4}/.test(flat) || /[A-HJ-NPR-Z0-9]{17}/.test(String(value).toUpperCase()) || /\d{10,}/.test(flat);
}
