export const whatsappLink = (phoneE164: string, message: string): string =>
  `https://wa.me/${phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

export const phoneLink = (phoneE164: string): string => `tel:+${phoneE164.replace(/\D/g, "")}`;

export const mapEmbedLink = (latitude: number, longitude: number, zoom = 17): string =>
  `https://www.google.com/maps/embed?pb=!1m3!2m1!1s${latitude},${longitude}!6i${zoom}!3m1!1ses!5m1!1ses`;

export const directionsLink = (latitude: number, longitude: number): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
