# Week 1 reflection

Answer each question in 1–3 sentences, in your own words.

1. What is the difference between building a UI imperatively (plain DOM code) and declaratively (React)?
    Building a UI imperatively tells the host how to change the UI, while declarative tells the host what the final UI should look like based on the refernce we provide

2. Why must a component name start with a capital letter?
    React sees that a capital letter signifies a custom component rather than another normal line of code

3. What does a fragment <>...</> do, and why not just use a <div>?
    Fragments group elements together withoud adding extra nodes which prevents unnecessary wrapper elements from breaking CSS layouts

4. Name one benefit of splitting the UI into small components.
    It allows for code reusability


# Week 6 Reflection

1. Explain, step by step, what happens from the moment you click Place order until the new order appears on your Orders page. Name the functions in your own code that run, and say why you never call setOrders yourself

    When I click PlaceOrder, the CheckoutForm validates my inputs and calls handlePlaceOrder in CartPage.jsx. The handler then awaits placeOrders in services/orders.js, which groups the cart items by vendorId and uses writeBatch(db) to write a new document per vendor into the to-level orders collection with its status and creation time. Once it resolves, cartPage calls clearCart() and navigates to /orders. OrdersPage runs useMyOrders() which opens a onSnapshot listener via suscribeToMyOrders function filtered with studentsUid = uid. Because onSnapshot is currently subscribed to the query, Firestore pushes the newly created order document straight into the snapshot callback, which invokes onData(orders). I don't need call setOrders manually after placing, updating, or cancelling an order because Firestore acts as the single source of truth and updates the React state automatically whenever the database changes.


2. Why is orders a top-level collection, and why does each order copy vendorName and each item’s name and price instead of storing only IDs?

    Making orders a top-level collection instead of nesting it under users or vendors makes querying straightforward in both directions: a student can fetch all of their orders across every shop with a single where query (studentUid=uid), and a vendor view can query its incoming orders with their own where query (vendorId=id) without needing collection-group queries. Inside each order document, vendorName and each item's name and price are copied at checkout rather than stored only as IDs for two reasons. First, displaying OrdersPage would  require more Firestore reads to look up vendor and menu documents for every order. Second, copying those values preserves a the corresponding order receipt. For example, if Kerabu Shack later renames a dish, updates a price, or removes an item from its menu, past orders still display the exact item names and prices paid when the order was placed.


3. Your personal feature: which Firestore path and fields hold its data, and which line of your code reads it? Paste that line

    My personal feature stores each item's category inside the menu subcollection under each vendor document at the Firestore path vendors/{vendorId}/menu/{itemId}, specifically in the string field category (alongside name, description, price, and available). When a user selects a specific category on Kerabu Shack's menu page, VendorPage passes activeCategory into useVendor(id, activeCategory), which calls subscribeToMenu in src/services/vendors.js to run a filtered Firestore onSnapshot query with where('category', '==', category) (dropping the where clause when "All" is selected):

    const q =
        typeof category === 'string' && category !== 'All'
            ? query(menuRef, where('category', '==', category))
            : menuRef

# Week 7 Reflection

1. Copy one rule from your firestore.rules (the order or the menu rule) and explain it line by line: who is allowed, and which condition stops everyone else

    Below is the orders collection security rule from my firestore.rules file, which enforces role-based access control on order creation, vendor status updates, and student modifications:

```javascript
    match /orders/{orderId} {
  allow read: if signedIn() && (resource.data.studentUid == request.auth.uid
    || resource.data.vendorOwnerUid == request.auth.uid || isAdmin());

  allow create: if signedIn()
    && request.resource.data.studentUid == request.auth.uid
    && request.resource.data.status == 'Received'
    && request.resource.data.vendorOwnerUid == vendorOwner(request.resource.data.vendorId);

  allow update: if signedIn()
    && resource.data.vendorOwnerUid == request.auth.uid
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status']);

  allow update: if signedIn()
    && resource.data.studentUid == request.auth.uid
    && resource.data.status == 'Received'
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['pickupTime']);

  allow delete: if signedIn()
    && resource.data.studentUid == request.auth.uid
    && resource.data.status == 'Received';
}
```

    Line 2 restricts read access so only three parties can view an order: the student who placed it, the owner of the stall, or an admin. 
    Lines 5–8 govern create, ensuring any authenticated user can only submit an order under their own studentUid, starting in the 'Received' state, and stamped with the stall's ownerId according to vendorOwner(...). Lines 10–12 allow the stall owner to update an order, while affectedKeys().hasOnly(['status']) stops them from altering the total price, items, or customer details. Lines 14–17 allow the student to update only pickupTime while the order is still 'Received', and lines 19–21 allow the student to delete or cancel the order under that same 'Received' condition—blocking anyone else, or even the student once preparation begins, with permission-denied

2. For users, vendors, menu and orders: who can read and who can write each one, according to your rules?

    - users/{uid}: Only the signed-in user matching {uid} (isUser(uid)) or an admin (isAdmin()) can read a profile. A user can create their own document only with the role student and update their own fields as long as role remains unchanged, whereas only an admin can change a user's role or delete a user document.
    - vendors/{vendorId}: Anyone (including unauthenticated visitors) can read stalls where approved == true, while unapproved stalls can only be read by their applicant or an admin. Any signed-in user can submit a vendor application, the stall owner can update stall details such as isOpen without changing approved or ownerUid, and only an admin can approve or delete a stall.
    - vendors/{vendorId}/menu/{itemId}: Anyone can read menu items (allow read: if true) so students can browse every stall's menu. Only the stall's owner or an admin can create, edit, or delete menu items.
    - orders/{orderId}: Only the ordering student, the owner of the vendor, or an admin can read an order. A student can create an order in 'Received' status and update pickupTime or delete it while 'Received', while the stall owner can update only the order's status.

3. Why is hiding the vendor buttons in React not enough to stop a student changing a menu price? What actually stops it?

    Hiding buttons is only on the interface, not real security. Anyone who opens browser DevTools can completely bypass the react UI and would have access to the firebase config keys, SDK methods, and others. What actually stops unauthorized access is the published firestore.rules file. With this file, any unauthorized manipulation of data will be rejected with permission-denied.

# Week 8 Reflection

1. List your tests (at least 3). For each: what it checks, and what bug it would catch.

    I wrote four automated test suites using Vitest and React Testing Library (npm run test:run) covering pure business logic, component rendering, and route protection:

    - src/__tests__/validation.test.js (validateCheckout): Checks that a complete checkout form returns no errors, empty fields report all three validation keys (name, mahallah, pickupTime), and out-of-hours times like 23:15 are rejected. This would catch regressions where invalid pickup times outside 7:00 am–10:00 pm or blank mahallah selections slip past client-side validation.

    - src/__tests__/MenuItemCard.test.jsx (MenuItemCard): Renders a menu card and checks that the dish name and two-decimal Ringgit price (RM 7.50) appear, clicking Add to cart calls onAdd with the item object, and an item with available: false disables the Sold out button. This would catch broken price formatting, disconnected click handlers, or students being able to add unavailable items to their cart.

    - src/__tests__/ProtectedRoute.test.jsx (ProtectedRoute): Mocks useAuth to verify that unauthenticated guests visiting /orders are redirected to /login, while signed-in users can view the orders route. This would catch accidental removal of route guards that expose protected pages to guests.

    - src/__tests__/features.test.js (filterByCategory): Verifies that selecting a specific category like 'Rice' returns only matching dishes, 'All' returns the full menu, and an unknown category like 'Desserts' cleanly returns an empty array instead of crashing.

2. Your deployment: the steps you ran, your live URL, and one problem you hit (e.g. 404 on refresh) with its fix.

    To deploy my CampusEats online, I ran firebase init hosting on my existing Firebase project which is campuseats-2412941, configured dist as the public directory with single-page app rewrites enabled, added "firestore": { "rules": "firestore.rules" } to firebase.json, and ran npm run deploy (npm run build && firebase deploy). My live application is published at [https://campuseats-2412941.web.app](https://campuseats-2412941.web.app), where deep links such as /orders and /vendor/kerabu-shack load directly without returning a 404 error. One bug I caught while profiling Kerabu Shack's menu page was that MenuItemCard components continued to re-render when adding an item to the cart because MenuList.jsx passed an inline arrow function (onAdd={() => addToCart(item)}), creating a brand-new function prop on every render. Replacing that inline wrapper with a direct reference (onAdd={addToCart}) fixed the prop instability, stopped all six menu cards from re-rendering unnecessarily, and cut commit render duration from 3.7 ms to 2.1 ms.

3. One decision from Weeks 5–8 you would make differently now, and why.

    If I were starting CampusEats again from Week 5, I would extract pure helper functions—such as validateCheckout in src/validation.js and filterByCategory in src/features.js into dedicated utility modules from the very beginning instead of embedding validation and filtering logic directly inside React components. Keeping logic inside components early on made the initial code quick to write, but it meant I had to refactor CheckoutForm.jsx and MenuList.jsx in Week 8 before I could write clean unit tests or wrap filterByCategory in useMemo. Similarly, I would finalize the full Firestore document schema (such as stamping vendorOwnerUid on orders alongside vendorId) before seeding test data, which would have avoided schema mismatches when tightening firestore.rules in Week 7. Designing pure, decoupled data functions and complete document schemas upfront makes both security rules and automated unit testing significantly smoother later in development.