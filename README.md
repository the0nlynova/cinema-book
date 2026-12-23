# Cinema seat booking

A 3D seat booking demo. Pick a gold seat, fly to it, see the screen from that exact spot, then book it.

It has two IMAX halls, seven films with links to their official trailers, and one admin panel for showtimes, films, prices, closed seats and bookings.

## Run it

There is nothing to build. Serve the folder with any web server:

```
npx serve .
```

Then open the address it prints. Add `#admin` to the address to open the admin panel. An internet connection is needed, because three.js and the fonts load from the web.

Opening `index.html` straight from disk also works, but YouTube trailers then open in a new tab instead of playing on the cinema screen.

## Files

| File | What it does |
| --- | --- |
| `plan.js` | Seat plans and room sizes of both halls |
| `film.js` | Default films, showtimes and trailers, and the pictures drawn on the screen |
| `hall.js` | The shared 3D engine: seats, lights, camera |
| `hall-grey.js`, `hall-blue.js` | How each hall looks |
| `store.js` | Saves films, prices, halls and bookings |
| `app.js` | The booking page |
| `admin.js`, `admin.css` | The admin panel |

## Before real use

This is a demo.

- The admin panel has no login. Anyone who opens the site can open it.
- Changes and bookings are saved in each visitor's own browser, so two people can book the same seat. Real sales need a server and a shared database.
- No payment is taken.
- Showtimes, prices and the crowd in the hall are samples. Hall sizes are estimated from photos.

Film titles, cinema brands and trailers belong to their owners. This project is not affiliated with them. The pictures on the cinema screen are original artwork, and no film material is included.
