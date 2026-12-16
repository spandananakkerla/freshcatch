Drop a product photo here named after the product's web address (slug), for example:
  hilsa-fish.jpg   rohu-fish.webp   broiler-chicken.png
The seed (npm run db:seed -- --force) picks it up for products that have no photo yet.
Or paste "/products/<file>" (or an images.unsplash.com / images.pexels.com link) into the product's
Photo field in the admin product form. Add the source and licence to CREDITS.md.
Until a product has a photo, its drawn picture (src/frontend/components/ui/ProductArt.tsx) is shown.
