<?php

use App\Http\Controllers\Api\AddonController;
use App\Http\Controllers\Api\Admin\ActivityLogController as AdminActivityLogController;
use App\Http\Controllers\Api\Admin\AddonController as AdminAddonController;
use App\Http\Controllers\Api\Admin\AddonGroupController as AdminAddonGroupController;
use App\Http\Controllers\Api\Admin\AuthController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\OrderPaymentProofController;
use App\Http\Controllers\Api\Admin\OrderRecapController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\Admin\PushNotificationController;
use App\Http\Controllers\Api\Admin\SettingController as AdminSettingController;
use App\Http\Controllers\Api\Admin\TestimonialController as AdminTestimonialController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\TestimonialController;
use App\Http\Controllers\GoogleDriveOAuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // ==========================
    // PUBLIC CATALOG
    // ==========================
    Route::middleware('throttle:public-api')->group(function () {

        Route::get('/categories', [CategoryController::class, 'index']);
        Route::get('/categories/{slug}', [CategoryController::class, 'show']);

        Route::get('/products', [ProductController::class, 'index']);
        Route::get('/products/{slug}', [ProductController::class, 'show']);

        Route::get('/addons', [AddonController::class, 'index']);
        Route::get('/addons/{slug}', [AddonController::class, 'show']);

        // Testimonials (Public)
        Route::get('/testimonials', [TestimonialController::class, 'index']);
        Route::get('/testimonials/check/{orderCode}', [TestimonialController::class, 'checkByOrder']);
        Route::post('/testimonials', [TestimonialController::class, 'store']);
    });

    // ==========================
    // CUSTOMER ORDERS
    // ==========================

    Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:create-order');

    Route::get('/orders/{orderCode}', [
        OrderController::class,
        'show',
    ])->middleware('throttle:public-api');

    Route::post('/orders/{orderCode}/confirm', [
        OrderController::class,
        'confirm',
    ])->middleware('throttle:confirm-order');

    Route::get('/capacity-check', [
        OrderController::class,
        'checkCapacity',
    ])->middleware('throttle:public-api');

    // ==========================
    // ADMIN
    // ==========================

    Route::prefix('admin')->group(function () {

        // Authentication
        Route::post('/login', [
            AuthController::class,
            'login',
        ])->middleware('throttle:admin-login');

        Route::middleware(['auth:sanctum', 'active_admin', 'throttle:admin-api'])->group(function () {

            Route::get('/me', [
                AuthController::class,
                'me',
            ]);

            Route::post('/logout', [
                AuthController::class,
                'logout',
            ]);

            // Dashboard overview
            Route::get('/dashboard', [
                DashboardController::class,
                'index',
            ]);

            // Kitchen Capacity & Settings
            Route::get('/settings/capacity', [
                AdminSettingController::class,
                'getCapacitySettings',
            ]);
            Route::put('/settings/capacity', [
                AdminSettingController::class,
                'updateCapacitySettings',
            ]);
            Route::post('/settings/capacity/overrides', [
                AdminSettingController::class,
                'storeOverride',
            ]);
            Route::delete('/settings/capacity/overrides/{date}', [
                AdminSettingController::class,
                'deleteOverride',
            ]);
            Route::get('/capacity/overview', [
                AdminSettingController::class,
                'getCapacityOverview',
            ]);

            // Product CRUD
            Route::apiResource(
                'products',
                AdminProductController::class
            );

            // Category CRUD
            Route::apiResource(
                'categories',
                AdminCategoryController::class
            );

            // Addons
            Route::apiResource(
                'addons',
                AdminAddonController::class
            );

            // Addon Groups
            Route::apiResource(
                'addon-groups',
                AdminAddonGroupController::class
            );

            // Order Recap & Export
            Route::get('/orders/recap', [
                OrderRecapController::class,
                'index',
            ]);

            Route::get('/orders/recap/export', [
                OrderRecapController::class,
                'export',
            ]);

            // orders
            Route::get('/orders', [
                AdminOrderController::class,
                'index',
            ]);

            Route::post('/orders', [
                AdminOrderController::class,
                'store',
            ]);

            Route::get('/orders/calendar', [
                AdminOrderController::class,
                'calendar',
            ]);

            Route::get('/orders/trash', [
                AdminOrderController::class,
                'trash',
            ]);

            Route::post('/orders/{id}/restore', [
                AdminOrderController::class,
                'restore',
            ]);

            Route::delete('/orders/{id}/force', [
                AdminOrderController::class,
                'forceDestroy',
            ])->middleware('super_admin');

            Route::get('/orders/{order}', [
                AdminOrderController::class,
                'show',
            ]);

            Route::match(['put', 'patch'], '/orders/{order}', [
                AdminOrderController::class,
                'update',
            ]);

            Route::delete('/orders/{order}', [
                AdminOrderController::class,
                'destroy',
            ]);

            Route::patch('/orders/{order}/status', [
                AdminOrderController::class,
                'updateStatus',
            ]);

            Route::patch('/orders/{order}/payment', [
                AdminOrderController::class,
                'updatePayment',
            ]);

            // Payment Proofs (Google Drive)
            Route::get('/orders/{order}/payment-proofs', [
                OrderPaymentProofController::class,
                'index',
            ]);

            Route::post('/orders/{order}/payment-proof', [
                OrderPaymentProofController::class,
                'store',
            ]);

            Route::post('/orders/{order}/payment-proofs/{paymentProof}/retry-drive', [
                OrderPaymentProofController::class,
                'retryDriveUpload',
            ]);

            Route::delete('/orders/{order}/payment-proofs/{paymentProof}', [
                OrderPaymentProofController::class,
                'destroy',
            ]);

            // Testimonials (Admin)
            Route::get('/testimonials', [AdminTestimonialController::class, 'index']);
            Route::post('/testimonials', [AdminTestimonialController::class, 'store']);
            Route::patch('/testimonials/{testimonial}/toggle', [AdminTestimonialController::class, 'toggle']);
            Route::put('/testimonials/{testimonial}', [AdminTestimonialController::class, 'update']);
            Route::delete('/testimonials/{testimonial}', [AdminTestimonialController::class, 'destroy']);

            // Web Push Notifications
            Route::get('/push/vapid-key', [PushNotificationController::class, 'getVapidKey']);
            Route::post('/push/subscribe', [PushNotificationController::class, 'subscribe']);
            Route::post('/push/unsubscribe', [PushNotificationController::class, 'unsubscribe']);
            Route::post('/push/test', [PushNotificationController::class, 'testPush']);
            Route::get('/push/status', [PushNotificationController::class, 'status']);

            // User / Admin Account Management (Super Admin only)
            Route::middleware('super_admin')->prefix('users')->group(function () {
                Route::get('/', [AdminUserController::class, 'index']);
                Route::post('/', [AdminUserController::class, 'store']);
                Route::get('/{user}', [AdminUserController::class, 'show']);
                Route::put('/{user}', [AdminUserController::class, 'update']);
                Route::delete('/{user}', [AdminUserController::class, 'destroy']);
                Route::patch('/{user}/toggle-status', [AdminUserController::class, 'toggleStatus']);
                Route::patch('/{user}/reset-password', [AdminUserController::class, 'resetPassword']);
            });

            // Activity Logs (Super Admin only)
            Route::middleware('super_admin')->prefix('activity-logs')->group(function () {
                Route::get('/', [AdminActivityLogController::class, 'index']);
                Route::get('/stats', [AdminActivityLogController::class, 'stats']);
                Route::post('/prune', [AdminActivityLogController::class, 'prune']);
            });

            // Google Drive OAuth Setup (Super Admin only)
            Route::get('/google-drive/auth-url', [GoogleDriveOAuthController::class, 'getAuthUrl'])
                ->middleware('super_admin');

        });

    });

    // Alias for Google Drive Auth URL
    Route::middleware(['auth:sanctum', 'active_admin', 'super_admin'])->group(function () {
        Route::get('/google-drive/auth-url', [GoogleDriveOAuthController::class, 'getAuthUrl']);
    });

});
