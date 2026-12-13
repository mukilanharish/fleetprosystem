# FleetPro - Fleet Management System

Task WD-LOG-002 (Data Alcott Systems, freeinternships.in): https://www.freeinternships.in/blog/

A frontend-only vehicle and driver management app built with HTML, CSS and JavaScript. No database: data lives in JavaScript objects and is saved to the browser's localStorage.

## Run it
Open `index.html` in a browser (or use the VS Code "Live Server" extension). Demo login: `admin@fleetpro.com` / `admin123`. You can also register a new account (stored in your browser only).

## Features
- Dashboard: fleet counts, status chart, fuel spend, fuel by vehicle, and a "needs attention" list (maintenance due within 7 days or overdue, licences expired or expiring within 30 days)
- Vehicles: add, edit, delete, search; duplicate plate and VIN checks
- Drivers: profiles, licence number and expiry status, contact, assigned vehicle
- Assignments: assign or unassign drivers (one vehicle per driver), with assignment history
- Maintenance: schedule, start (vehicle moves to Maintenance), complete (vehicle returns to Active), service history
- Fuel: log fill-ups with odometer; mileage (km/L) is calculated from the readings
- Reports: cost analysis per vehicle (fuel + maintenance), driver overview, CSV export
- Login / Register, dark mode, responsive layout with a mobile menu

Vehicle statuses: Active, Maintenance, Out of Service, Reserved.

## Files
- `index.html` - page structure, login screen, sidebar and top bar
- `style.css` - blue theme (#2563EB, #FFFFFF, #F4F7FB), dark mode, responsive rules
- `script.js` - data, pages, CRUD, assignments, maintenance, fuel, reports, auth

## Deploy
Push to a public GitHub repo, then enable GitHub Pages (Settings > Pages), or drag the folder into Netlify / Vercel.

## Reset demo data
In the browser console run `localStorage.clear()` and refresh.
