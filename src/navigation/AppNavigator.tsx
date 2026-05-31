import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { isLoggedIn } from '../services/authService';
import { useAppTheme } from '../theme/theme';

import LoginScreen from '../screens/auth/LoginScreen';
import HomeScreen from '../screens/home/HomeScreen';
import SettingScreen from '../screens/setting/SettingScreen';

import BalanceScreen from '../screens/balance/BalanceScreen';

import SupplierScreen from '../screens/supplier/SupplierScreen';
import SupplierFormScreen from '../screens/supplier/SupplierFormScreen';

import CustomerScreen from '../screens/customer/CustomerScreen';
import CustomerFormScreen from '../screens/customer/CustomerFormScreen';

import ProductScreen from '../screens/product/ProductScreen';
import ProductFormScreen from '../screens/product/ProductFormScreen';

import UserScreen from '../screens/user/UserScreen';
import UserFormScreen from '../screens/user/UserFormScreen';

// Purchase
import PurchaseScreen from '../screens/purchase/PurchaseScreen';
import PurchaseFormScreen from '../screens/purchase/PurchaseFormScreen';

// Sale
import SaleScreen from '../screens/sale/SaleScreen';
import SaleFormScreen from '../screens/sale/SaleFormScreen';

// Transfer
import TransferScreen from '../screens/transfer/TransferScreen';
import TransferFormScreen from '../screens/transfer/TransferFormScreen';

// Charge
import ChargeScreen from '../screens/charge/ChargeScreen';
import ChargeFormScreen from '../screens/charge/ChargeFormScreen';

// Payment
import PaymentScreen from '../screens/payment/PaymentScreen';
import PaymentFormScreen from '../screens/payment/PaymentFormScreen';

// Transaction (Crédits)
import TransactionScreen from '../screens/transaction/TransactionScreen';
import TransactionFormScreen from '../screens/transaction/TransactionFormScreen';

// Category / SubCategory
import CategoryScreen from '../screens/category/CategoryScreen';
import CategoryFormScreen from '../screens/category/CategoryFormScreen';
import SubCategoryScreen from '../screens/subCategory/SubCategoryScreen';
import SubCategoryFormScreen from '../screens/subCategory/SubCategoryFormScreen';

// Stock / Borne
import StockScreen from '../screens/stock/StockScreen';
import BorneScreen from '../screens/borne/BorneScreen';
import BorneFormScreen from '../screens/borne/BorneFormScreen';

// Sessions / Partners
import SessionsScreen from '../screens/session/SessionsScreen';
import PartnersScreen from '../screens/partner/PartnersScreen';
import PartnersFormScreen from '../screens/partner/PartnersFormScreen';

export type RootStackParamList = {
    Login: undefined;
    Home: { user?: any };
    Settings: undefined;
    Balance: undefined;
    Supplier: undefined;
    SupplierForm: { supplier: any | null };
    Customer: undefined;
    CustomerForm: { customer: any | null };
    Product: undefined;
    ProductForm: { product: any | null };
    User: undefined;
    UserForm: { user: any | null };
    Purchase: undefined;
    PurchaseForm: { purchase: any | null };
    Sale: undefined;
    SaleForm: { sale: any | null };
    Transfer: undefined;
    TransferForm: { transfer: any | null };
    Charge: undefined;
    ChargeForm: { charge: any | null };
    Payment: undefined;
    PaymentForm: { payment: any | null };
    Transaction: undefined;
    TransactionForm: { transaction: any | null };
    Category: undefined;
    CategoryForm: { category: any | null };
    SubCategory: undefined;
    SubCategoryForm: { subCategory: any | null };
    Stock: undefined;
    Borne: undefined;
    BorneForm: { borne: any | null };
    Sessions: undefined;
    Partners: undefined;
    PartnersForm: { partner: any | null };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
    const { colors } = useAppTheme();
    const [initialRoute, setInitialRoute] = useState<'Login' | 'Home' | null>(null);

    useEffect(() => {
        const checkAuth = async () => {
            const loggedIn = await isLoggedIn();
            setInitialRoute(loggedIn ? 'Home' : 'Login');
        };
        checkAuth();
    }, []);

    // Splash / loading pendant vérification du token
    // if (!initialRoute) {
    //     return (
    //         <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
    //             <ActivityIndicator size="large" color={colors.primary} />
    //         </View>
    //     );
    // }

    return (
        <Stack.Navigator
            // initialRouteName={initialRoute}
            screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        >
            {/* ── Auth ── */}
            <Stack.Screen name="Login" component={LoginScreen} />

            {/* ── Main ── */}
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Settings" component={SettingScreen}
                options={{ animation: 'slide_from_bottom' }}
            />

            {/* ── Balance ── */}
            <Stack.Screen name="Balance" component={BalanceScreen} />

            {/* ── Supplier ── */}
            <Stack.Screen name="Supplier" component={SupplierScreen} />
            <Stack.Screen name="SupplierForm" component={SupplierFormScreen} />

            {/* ── Customer ── */}
            <Stack.Screen name="Customer" component={CustomerScreen} />
            <Stack.Screen name="CustomerForm" component={CustomerFormScreen} />

            {/* ── Product ── */}
            <Stack.Screen name="Product" component={ProductScreen} />
            <Stack.Screen name="ProductForm" component={ProductFormScreen} />

            {/* ── User ── */}
            <Stack.Screen name="User" component={UserScreen} />
            <Stack.Screen name="UserForm" component={UserFormScreen} />

            {/* ── Purchase ── */}
            <Stack.Screen name="Purchase" component={PurchaseScreen} />
            <Stack.Screen name="PurchaseForm" component={PurchaseFormScreen} />

            {/* ── Sale ── */}
            {/* <Stack.Screen name="Sale" component={SaleScreen} /> */}
            {/* <Stack.Screen name="SaleForm" component={SaleFormScreen} /> */}

            {/* ── Transfer ── */}
            {/* <Stack.Screen name="Transfer" component={TransferScreen} /> */}
            {/* <Stack.Screen name="TransferForm" component={TransferFormScreen} /> */}

            {/* ── Charge ── */}
            <Stack.Screen name="Charge" component={ChargeScreen} />
            <Stack.Screen name="ChargeForm" component={ChargeFormScreen} />

            {/* ── Payment ── */}
            {/* <Stack.Screen name="Payment" component={PaymentScreen} /> */}
            {/* <Stack.Screen name="PaymentForm" component={PaymentFormScreen} /> */}

            {/* ── Transaction (Crédits) ── */}
            {/* <Stack.Screen name="Transaction" component={TransactionScreen} /> */}
            {/* <Stack.Screen name="TransactionForm" component={TransactionFormScreen} /> */}

            {/* ── Category ── */}
            <Stack.Screen name="Category" component={CategoryScreen} />
            <Stack.Screen name="CategoryForm" component={CategoryFormScreen} />

            {/* ── SubCategory ── */}
            <Stack.Screen name="SubCategory" component={SubCategoryScreen} />
            {/* <Stack.Screen name="SubCategoryForm" component={SubCategoryFormScreen} /> */}

            {/* ── Stock ── */}
            <Stack.Screen name="Stock" component={StockScreen} />

            {/* ── Borne ── */}
            <Stack.Screen name="Borne" component={BorneScreen} />
            <Stack.Screen name="BorneForm" component={BorneFormScreen} />

            {/* ── Sessions ── */}
            {/* <Stack.Screen name="Sessions" component={SessionsScreen} /> */}

            {/* ── Partners ── */}
            {/* <Stack.Screen name="Partners" component={PartnersScreen} /> */}
            {/* <Stack.Screen name="PartnersForm" component={PartnersFormScreen} /> */}
        </Stack.Navigator>
    );
};

export default AppNavigator;