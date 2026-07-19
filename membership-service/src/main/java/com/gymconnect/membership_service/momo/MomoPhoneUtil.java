package com.gymconnect.membership_service.momo;

import java.util.regex.Pattern;

// Normalizes a Ghanaian MTN number into the MSISDN format MoMo's API expects
// (233XXXXXXXXX, no '+', no leading 0). Accepts what a person would actually
// type: 0244123456, +233244123456, or 233244123456. This is the server-side
// authority on validity — the RN app does its own lightweight check too, but
// that's only for fast feedback; this is what actually gets trusted.
public final class MomoPhoneUtil {

    // MTN Ghana mobile prefixes (after the leading 0 or 233). Other Ghanaian
    // networks (Vodafone/Telecel, AirtelTigo) use different prefixes and
    // can't hold a MoMo wallet under MTN's Collections product.
    private static final Pattern MTN_LOCAL = Pattern.compile("^0(24|25|53|54|55|59)\\d{7}$");
    private static final Pattern MTN_MSISDN = Pattern.compile("^233(24|25|53|54|55|59)\\d{7}$");

    private MomoPhoneUtil() {
    }

    public static String normalize(String rawPhone) {
        if (rawPhone == null) {
            throw new IllegalArgumentException("Phone number is required");
        }
        String cleaned = rawPhone.replaceAll("[\\s\\-()]", "");
        if (cleaned.startsWith("+")) {
            cleaned = cleaned.substring(1);
        }

        String msisdn;
        if (MTN_LOCAL.matcher(cleaned).matches()) {
            msisdn = "233" + cleaned.substring(1);
        } else if (MTN_MSISDN.matcher(cleaned).matches()) {
            msisdn = cleaned;
        } else {
            throw new IllegalArgumentException(
                    "Enter a valid MTN Mobile Money number (e.g. 024XXXXXXX or +233 24 XXX XXXX)");
        }

        return msisdn;
    }
}
