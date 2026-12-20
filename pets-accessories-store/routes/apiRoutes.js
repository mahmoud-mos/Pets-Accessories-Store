const express = require('express');
const router = express.Router();

const AuthController = require('../controllers/AuthController');
const ProductCatalogController = require('../controllers/ProductCatalogController');
const { CustomizationController } = require('../controllers/CustomizationController');
const CartAndOrderController = require('../controllers/CartAndOrderController');
const AdminController = require('../controllers/AdminController');

// Auth & Account
router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);
router.post('/auth/logout', AuthController.logout);
router.get('/auth/me', AuthController.me);
router.put('/auth/profile', AuthController.requireAuth, AuthController.updateProfile);

// Product Catalog & Search
router.get('/catalog/meta', ProductCatalogController.getMeta);
router.get('/catalog/products', ProductCatalogController.listProducts);
router.get('/catalog/products/:id', ProductCatalogController.getProductDetail);

// 3D Customizer
router.get('/customizer/options', CustomizationController.getOptions);
router.post('/customizer/price', CustomizationController.calculateDynamicPrice);
router.post('/customizer/designs', AuthController.requireAuth, CustomizationController.saveDesign);
router.get('/customizer/designs', AuthController.requireAuth, CustomizationController.listSavedDesigns);

// Mixed Cart, Checkout, Orders & Support Requests
router.get('/cart', AuthController.requireAuth, CartAndOrderController.getCart);
router.post('/cart', AuthController.requireAuth, CartAndOrderController.addToCart);
router.put('/cart/:cartItemId', AuthController.requireAuth, CartAndOrderController.updateCartItem);
router.delete('/cart/:cartItemId', AuthController.requireAuth, CartAndOrderController.removeCartItem);

router.post('/orders/checkout', AuthController.requireAuth, CartAndOrderController.checkout);
router.get('/orders/my', AuthController.requireAuth, CartAndOrderController.getMyOrders);
router.post('/orders/:orderId/cancel', AuthController.requireAuth, CartAndOrderController.cancelOrder);

router.post('/requests', AuthController.requireAuth, CartAndOrderController.submitRequest);
router.get('/requests/my', AuthController.requireAuth, CartAndOrderController.getMyRequests);

// Admin Dashboard (RBAC Protected)
router.post('/admin/products', AuthController.requireAdmin, AdminController.addProduct);
router.put('/admin/products/:id', AuthController.requireAdmin, AdminController.editProduct);
router.delete('/admin/products/:id', AuthController.requireAdmin, AdminController.deleteProduct);
router.put('/admin/options/:id', AuthController.requireAdmin, AdminController.updateCustomizationOption);
router.get('/admin/orders', AuthController.requireAdmin, AdminController.listOrders);
router.put('/admin/orders/:orderId/status', AuthController.requireAdmin, AdminController.updateOrderStatus);
router.get('/admin/users', AuthController.requireAdmin, AdminController.listUsers);
router.put('/admin/users/:userId', AuthController.requireAdmin, AdminController.updateUser);
router.get('/admin/requests', AuthController.requireAdmin, AdminController.listRequests);
router.put('/admin/requests/:requestId/resolve', AuthController.requireAdmin, AdminController.resolveRequest);
router.get('/admin/reports', AuthController.requireAdmin, AdminController.getReports);

module.exports = router;
