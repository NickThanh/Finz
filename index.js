import React from 'react';
import { AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Line, Label } from 'recharts';
import { Home, FileText, DollarSign, Receipt, Settings, Bell, UserCircle, ChevronDown, ChevronUp, Search, PlusCircle, X, Sun, Moon, TrendingUp, TrendingDown, MoreVertical, AlertCircle, Edit, Trash2, Download, Users, Store, Paperclip, Eye, LogOut, Target, BarChart2, BrainCircuit, Sparkles, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight, Briefcase, MapPin, Repeat } from 'lucide-react';

// Firebase Imports
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken, signOut } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, doc, setDoc, getDoc, deleteDoc, updateDoc, where, getDocs } from 'firebase/firestore';
import { Toaster, toast } from 'react-hot-toast';


// --- FIREBASE CONFIGURATION --- //
// NOTE: This configuration is provided by the environment.
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- BENCHMARK DATA --- //
// Source: OECD Data & other statistical sources for monthly household spending.
// This is a simplified model. In a real-world app, this would come from a dedicated API.
const householdSpendingBenchmark = {
    "USA": { base: 2500, perAdult: 1000, perChild: 500 },
    "Canada": { base: 2200, perAdult: 900, perChild: 450 },
    "UK": { base: 1800, perAdult: 800, perChild: 400 },
    "Australia": { base: 2400, perAdult: 950, perChild: 480 },
    "Germany": { base: 1700, perAdult: 750, perChild: 380 },
    "Vietnam": { base: 400, perAdult: 150, perChild: 75 },
    "Singapore": { base: 2800, perAdult: 1200, perChild: 600 },
};

const countries = Object.keys(householdSpendingBenchmark);

// --- HELPER & UI COMPONENTS --- //

const Card = ({ children, className = '', ...props }) => (
    <div className={`bg-white dark:bg-gray-800/50 rounded-xl shadow-md transition-all duration-300 ${className}`} {...props}>
        {children}
    </div>
);

const StatusBadge = ({ status }) => {
    const baseClasses = "px-3 py-1 text-xs font-semibold rounded-full inline-block tracking-wide";
    const statusClasses = {
        Paid: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300",
        Sent: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300",
        Overdue: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300",
        Draft: "bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300",
        Pending: "bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300",
        Approved: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300",
        "Waiting for Payment": "bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300",
        Scheduled: "bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300",
    };
    return <span className={`${baseClasses} ${statusClasses[status] || statusClasses['Draft']}`}>{status}</span>;
};

const Modal = ({ isOpen, onClose, title, children, footer }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg m-4 flex flex-col max-h-[90vh] transform transition-all duration-300 ease-out scale-95 animate-scale-in">
                <div className="flex justify-between items-center p-5 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" aria-label="Close modal">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto flex-1">
                    {children}
                </div>
                {footer && (
                    <div className="flex-shrink-0 p-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700 rounded-b-2xl">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
    if (!isOpen) return null;
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <p className="text-gray-600 dark:text-gray-300">{message}</p>
            <div className="flex justify-end gap-4 pt-6">
                <button onClick={onClose} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button onClick={onConfirm} className="px-4 py-2 font-semibold text-white bg-red-600 border border-transparent rounded-lg shadow-sm hover:bg-red-700 transition-colors">Confirm</button>
            </div>
        </Modal>
    );
};


const EmptyState = ({ icon, title, message }) => (
    <div className="text-center py-16 px-6 bg-gray-50 dark:bg-gray-800/30 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700">
        <div className="inline-block bg-gray-100 dark:bg-gray-700 p-4 rounded-full">
            {React.createElement(icon, { className: "w-10 h-10 text-gray-400 dark:text-gray-500" })}
        </div>
        <h3 className="mt-4 text-lg font-semibold text-gray-800 dark:text-gray-200">{title}</h3>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{message}</p>
    </div>
);

const SkeletonLoader = () => (
    <div className="space-y-8 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
            <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
            <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
            <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
        </div>
        <div className="h-96 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
    </div>
);

// --- CUSTOM CHART COMPONENTS --- //
const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
                <p className="label text-sm font-bold text-gray-800 dark:text-gray-200">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color }} className="intro text-sm font-medium">
                        {`${p.name}: $${p.value.toFixed(2)}`}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

// --- MAIN SECTIONS --- //
const Dashboard = ({ transactions, invoices, bills, householdProfile }) => {
    const summary = React.useMemo(() => {
        const result = transactions.reduce((acc, t) => {
            if (t.type === 'income') acc.revenue += t.amount;
            if (t.type === 'expense') acc.expenses += t.amount;
            return acc;
        }, { revenue: 0, expenses: 0 });
        result.netIncome = result.revenue - result.expenses;
        result.invoicesDue = invoices.filter(i => i.status === 'Sent' || i.status === 'Overdue' || i.status === 'Waiting for Payment').reduce((sum, i) => sum + i.amount, 0);
        return result;
    }, [transactions, invoices, bills]);

    const chartData = React.useMemo(() => {
        const getBenchmarkSpending = (profile) => {
            if (!profile || !profile.country || !householdSpendingBenchmark[profile.country]) {
                return null;
            }
            const benchmark = householdSpendingBenchmark[profile.country];
            const adults = parseInt(profile.adults, 10) || 1;
            const children = parseInt(profile.children, 10) || 0;
            return benchmark.base + (adults * benchmark.perAdult) + (children * benchmark.perChild);
        };
        
        const benchmark = getBenchmarkSpending(householdProfile);

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const data = months.map(m => ({ name: m, Income: 0, Expense: 0, Benchmark: benchmark }));
        
        transactions.forEach(t => {
            const date = new Date(t.date);
            if (date.toString() !== 'Invalid Date') {
                const monthIndex = date.getMonth();
                if (t.type === 'income') {
                    data[monthIndex].Income += t.amount;
                } else {
                    data[monthIndex].Expense += t.amount;
                }
            }
        });
        return data.slice(0, new Date().getMonth() + 1);
    }, [transactions, householdProfile]);

    const summaryCards = [
        { title: 'Total Income', value: `$${summary.revenue.toFixed(2)}`, icon: DollarSign, color: 'text-green-500' },
        { title: 'Total Expenses', value: `$${summary.expenses.toFixed(2)}`, icon: TrendingDown, color: 'text-red-500' },
        { title: 'Net Income', value: `$${summary.netIncome.toFixed(2)}`, icon: TrendingUp, color: 'text-blue-500' },
        { title: 'Invoices Due', value: `$${summary.invoicesDue.toFixed(2)}`, icon: Receipt, color: 'text-yellow-500' },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {summaryCards.map((card, index) => (
                    <Card key={index} className="p-5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-medium text-gray-500 dark:text-gray-400">{card.title}</h3>
                            <div className={`p-2 bg-gray-100 dark:bg-gray-700/50 rounded-lg`}>
                                <card.icon className={`w-5 h-5 ${card.color}`} />
                            </div>
                        </div>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white mt-3">{card.value}</p>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Income vs Expense</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Monthly overview of your financial flow.</p>
                    <div className="h-80 mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData} margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                                <defs>
                                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#34d399" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f87171" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#f87171" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
                                <XAxis dataKey="name" tick={{ fill: 'rgb(156 163 175)', fontSize: 12 }} axisLine={{ stroke: 'rgba(128, 128, 128, 0.2)' }} tickLine={false} />
                                <YAxis tick={{ fill: 'rgb(156 163 175)', fontSize: 12 }} axisLine={{ stroke: 'rgba(128, 128, 128, 0.2)' }} tickLine={false} tickFormatter={(value) => `$${value/1000}k`}>
                                    <Label value="Amount ($)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: 'rgb(156 163 175)' }} dx={-20} />
                                </YAxis>
                                <Tooltip content={<CustomTooltip />} />
                                <Legend iconType="circle" iconSize={10} />
                                <Area type="monotone" dataKey="Income" name="Income" stroke="#34d399" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={2} activeDot={{ r: 6 }} />
                                <Area type="monotone" dataKey="Expense" name="Expense" stroke="#f87171" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={2} activeDot={{ r: 6 }} />
                                {householdProfile?.country && <Line type="monotone" dataKey="Benchmark" stroke="#FFD700" strokeDasharray="5 5" name="Avg. Household Spending" dot={false} strokeWidth={2} />}
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
                <Card className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Your latest financial movements.</p>
                    {transactions.length > 0 ? (
                        <ul className="mt-4 space-y-4">
                            {transactions.slice(0, 5).map(t => (
                                <li key={t.id} className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-gray-800 dark:text-gray-200">{t.description}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{new Date(t.date).toLocaleDateString()}</p>
                                    </div>
                                    <p className={`font-semibold ${t.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                                        {t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState icon={FileText} title="No Transactions" message="Add a transaction to get started." />
                    )}
                </Card>
            </div>
        </div>
    );
};

const DataTable = ({ headers, data, renderRow, emptyState }) => {
    return (
        <div className="overflow-x-auto">
            {data.length > 0 ? (
                <table className="w-full text-left">
                    <thead className="border-b-2 border-gray-100 dark:border-gray-700">
                        <tr>
                            {headers.map((header) => (
                                <th key={header} className="p-4 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{header}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((item, index) => renderRow(item, index))}
                    </tbody>
                </table>
            ) : (
                emptyState
            )}
        </div>
    );
};

const Transactions = ({ transactions, onAddNew, scriptsLoaded }) => {
    const [searchTerm, setSearchTerm] = React.useState('');
    const [sortBy, setSortBy] = React.useState('date');
    const [sortOrder, setSortOrder] = React.useState('desc');
    const [isExportMenuOpen, setExportMenuOpen] = React.useState(false);

    const filteredTransactions = React.useMemo(() => {
        let result = [...transactions].filter(t =>
            t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        result.sort((a, b) => {
            const valueA = sortBy === 'amount' ? a[sortBy] : new Date(a[sortBy]);
            const valueB = sortBy === 'amount' ? b[sortBy] : new Date(b[sortBy]);
            return sortOrder === 'asc' ? (valueA < valueB ? -1 : 1) : (valueB < valueA ? -1 : 1);
        });
        return result;
    }, [transactions, searchTerm, sortBy, sortOrder]);
    
    const exportToPDF = () => {
        const doc = new window.jspdf.jsPDF();
        const exportDate = new Date().toLocaleDateString();
        const totalAmount = filteredTransactions.reduce((sum, t) => {
            return t.type === 'income' ? sum + t.amount : sum - t.amount;
        }, 0);

        // Header
        doc.setFontSize(20);
        doc.text("Transaction Report", 14, 22);
        doc.setFontSize(10);
        doc.text("Account: Alex Turner", 14, 30);
        doc.text(`Date: ${exportDate}`, doc.internal.pageSize.getWidth() - 14, 30, { align: 'right' });

        // Table
        const tableColumn = ['Date', 'Description', 'Category', 'Type', 'Amount'];
        const tableRows = filteredTransactions.map(t => [
            new Date(t.date).toLocaleDateString(), 
            t.description, 
            t.category, 
            t.type.charAt(0).toUpperCase() + t.type.slice(1),
            `$${t.amount.toFixed(2)}`
        ]);

        doc.autoTable({
            startY: 35,
            head: [tableColumn],
            body: tableRows,
            foot: [
                [{ 
                    content: 'Total', 
                    colSpan: 4, 
                    styles: { halign: 'right', fontStyle: 'bold' } 
                }, 
                { 
                    content: `$${totalAmount.toFixed(2)}`, 
                    styles: { halign: 'left', fontStyle: 'bold' } 
                }]
            ],
            headStyles: { fillColor: [22, 163, 74] },
            columnStyles: {
                0: { halign: 'left' },
                1: { halign: 'left' },
                2: { halign: 'left' },
                3: { halign: 'left' },
                4: { halign: 'left' }
            },
            footStyles: { fillColor: [240, 240, 240], textColor: [0,0,0] },
        });
        doc.save('transactions.pdf');
        setExportMenuOpen(false);
    };

    const exportToExcel = () => {
        const worksheet = window.XLSX.utils.json_to_sheet(filteredTransactions.map(t => ({
            Date: t.date,
            Description: t.description,
            Category: t.category,
            Type: t.type,
            Amount: t.amount
        })));
        const workbook = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
        window.XLSX.writeFile(workbook, "transactions.xlsx");
        setExportMenuOpen(false);
    };

    const headers = ['Date', 'Description', 'Category', 'Type', 'Amount'];
    const renderRow = (t) => (
        <tr key={t.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4 text-gray-700 dark:text-gray-300 whitespace-nowrap">{new Date(t.date).toLocaleDateString()}</td>
            <td className="p-4 font-medium text-gray-900 dark:text-white">{t.description}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{t.category}</td>
            <td className="p-4">
                <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${t.type === 'income' ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>
                    {t.type}
                </span>
            </td>
            <td className={`p-4 font-semibold ${t.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                ${t.amount.toFixed(2)}
            </td>
        </tr>
    );

    return (
        <Card className="animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Transactions</h2>
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search transactions..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            aria-label="Search transactions"
                        />
                    </div>
                    <div className="relative">
                        <button 
                            onClick={() => setExportMenuOpen(!isExportMenuOpen)} 
                            disabled={!scriptsLoaded}
                            className="flex items-center gap-2 bg-gray-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors shadow-md hover:shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed" 
                            aria-label="Export transactions"
                        >
                            <Download className="w-5 h-5" />
                            Export
                            <ChevronDown className={`w-4 h-4 transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isExportMenuOpen && (
                            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg z-10">
                                <button onClick={exportToPDF} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">Export as PDF</button>
                                <button onClick={exportToExcel} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">Export as Excel</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <DataTable headers={headers} data={filteredTransactions} renderRow={renderRow} emptyState={
                <div className="p-6">
                    <EmptyState icon={FileText} title="No Transactions Found" message="Try adjusting your search or add a new transaction." />
                </div>
            }/>
        </Card>
    );
};

const IncomesComponent = ({ 
    invoices, 
    salaries,
    onCreateNewInvoice, 
    onEditInvoice, 
    onDeleteInvoice,
    onCreateNewSalary,
    onEditSalary,
    onDeleteSalary
}) => {
    const [activeTab, setActiveTab] = React.useState('invoices');

    const invoiceHeaders = ['Invoice #', 'Customer', 'Issue Date', 'Due Date', 'Status', 'Amount', 'Actions'];
    const renderInvoiceRow = (i) => (
        <tr key={i.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4 font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap">{i.invoiceNumber}</td>
            <td className="p-4 font-medium text-gray-900 dark:text-white">{i.customer}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{new Date(i.issueDate).toLocaleDateString()}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{new Date(i.dueDate).toLocaleDateString()}</td>
            <td className="p-4"><StatusBadge status={i.status} /></td>
            <td className="p-4 font-semibold text-gray-900 dark:text-white">${i.amount.toFixed(2)}</td>
            <td className="p-4">
                <div className="flex items-center justify-start gap-2">
                    {i.attachmentData && (
                         <button onClick={() => window.open(i.attachmentData, '_blank')} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="View attachment">
                            <Eye className="w-4 h-4" />
                        </button>
                    )}
                    <button onClick={() => onEditInvoice(i)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Edit invoice">
                        <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDeleteInvoice(i.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Delete invoice">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );

    const salaryHeaders = ['Company', 'Description', 'Receive Date', 'Amount', 'Actions'];
    const renderSalaryRow = (s) => (
        <tr key={s.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4 font-medium text-gray-900 dark:text-white">{s.companyName}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{s.description}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{new Date(s.receiveDate).toLocaleDateString()}</td>
            <td className="p-4 font-semibold text-green-500">${s.amount.toFixed(2)}</td>
            <td className="p-4">
                <div className="flex items-center justify-start gap-2">
                    {s.attachmentData && (
                         <button onClick={() => window.open(s.attachmentData, '_blank')} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="View attachment">
                            <Eye className="w-4 h-4" />
                        </button>
                    )}
                    <button onClick={() => onEditSalary(s)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Edit salary">
                        <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDeleteSalary(s.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Delete salary">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );

    return (
       <Card className="animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-center p-6 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 md:mb-0">Incomes</h2>
                <div className="flex items-center gap-4">
                     <button onClick={onCreateNewSalary} className="flex items-center gap-2 bg-green-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition-colors shadow-md hover:shadow-lg" aria-label="Create new salary">
                        <PlusCircle className="w-5 h-5" />
                        Create Salary
                    </button>
                    <button onClick={onCreateNewInvoice} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg" aria-label="Create new invoice">
                        <PlusCircle className="w-5 h-5" />
                        Create Invoice
                    </button>
                </div>
            </div>
            <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex gap-6 px-6">
                    <button 
                        onClick={() => setActiveTab('invoices')} 
                        className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                            activeTab === 'invoices' 
                            ? 'border-blue-500 text-blue-600' 
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-600'
                        }`}
                    >
                        Invoices
                    </button>
                    <button 
                        onClick={() => setActiveTab('salaries')} 
                        className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                            activeTab === 'salaries' 
                            ? 'border-blue-500 text-blue-600' 
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-600'
                        }`}
                    >
                        Salaries
                    </button>
                </nav>
            </div>
            <div className="p-0">
                {activeTab === 'invoices' && (
                    <DataTable headers={invoiceHeaders} data={invoices} renderRow={renderInvoiceRow} emptyState={
                        <div className="p-6">
                            <EmptyState icon={DollarSign} title="No Invoices Yet" message="Create your first invoice to get paid." />
                        </div>
                    }/>
                )}
                {activeTab === 'salaries' && (
                    <DataTable headers={salaryHeaders} data={salaries} renderRow={renderSalaryRow} emptyState={
                        <div className="p-6">
                            <EmptyState icon={Briefcase} title="No Salaries Yet" message="Log your first salary to track your payroll income." />
                        </div>
                    }/>
                )}
            </div>
        </Card>
    );
};


const Bills = ({ bills, onCreateNew, onEdit, onDelete }) => {
    const headers = ['Bill #', 'Vendor', 'Due Date', 'Status', 'Amount', 'Actions'];
    const renderRow = (b) => (
        <tr key={b.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4 font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap">{b.billNumber}</td>
            <td className="p-4 font-medium text-gray-900 dark:text-white">{b.vendor}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{new Date(b.dueDate).toLocaleDateString()}</td>
            <td className="p-4"><StatusBadge status={b.status} /></td>
            <td className="p-4 font-semibold text-gray-900 dark:text-white">${b.amount.toFixed(2)}</td>
            <td className="p-4">
                <div className="flex items-center justify-start gap-2">
                     {b.attachmentData && (
                         <button onClick={() => window.open(b.attachmentData, '_blank')} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="View attachment">
                            <Eye className="w-4 h-4" />
                        </button>
                    )}
                    <button onClick={() => onEdit(b)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Edit bill">
                        <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(b.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Delete bill">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );
    return (
        <Card className="animate-fade-in">
            <div className="flex justify-between items-center mb-6 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Bills</h2>
                <button onClick={onCreateNew} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg" aria-label="Create new bill">
                    <PlusCircle className="w-5 h-5" />
                    Create Bill
                </button>
            </div>
            <DataTable headers={headers} data={bills} renderRow={renderRow} emptyState={
                <div className="p-6">
                    <EmptyState icon={Receipt} title="No Bills to Pay" message="You're all caught up! Add a new bill to track it here." />
                </div>
            }/>
        </Card>
    );
};

const Customers = ({ customers, onCreateNew, onEdit, onDelete }) => {
    const [searchTerm, setSearchTerm] = React.useState('');

    const filteredCustomers = React.useMemo(() => {
        return customers.filter(customer =>
            customer.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [customers, searchTerm]);

    const headers = ['Name', 'Email', 'Phone', 'Actions'];
    const renderRow = (c) => (
        <tr key={c.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4 font-medium text-gray-900 dark:text-white">{c.name}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{c.email}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{c.phone}</td>
            <td className="p-4">
                <div className="flex items-center justify-start gap-2">
                    <button onClick={() => onEdit(c)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Edit customer">
                        <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(c.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Delete customer">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );

    return (
        <Card className="animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 p-6">
                 <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Customers</h2>
                 <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search customers..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            aria-label="Search customers"
                        />
                    </div>
                    <button onClick={onCreateNew} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg" aria-label="Create new customer">
                        <PlusCircle className="w-5 h-5" />
                        Create
                    </button>
                </div>
            </div>
            <DataTable headers={headers} data={filteredCustomers} renderRow={renderRow} emptyState={
                <div className="p-6">
                    <EmptyState icon={Users} title="No Customers Yet" message="Add your first customer to get started." />
                </div>
            }/>
        </Card>
    );
};

const Vendors = ({ vendors, onCreateNew, onEdit, onDelete }) => {
    const [searchTerm, setSearchTerm] = React.useState('');

    const filteredVendors = React.useMemo(() => {
        return vendors.filter(vendor =>
            vendor.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [vendors, searchTerm]);

    const headers = ['Name', 'Email', 'Phone', 'Actions'];
    const renderRow = (v) => (
        <tr key={v.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4 font-medium text-gray-900 dark:text-white">{v.name}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{v.email}</td>
            <td className="p-4 text-gray-700 dark:text-gray-300">{v.phone}</td>
            <td className="p-4">
                <div className="flex items-center justify-start gap-2">
                    <button onClick={() => onEdit(v)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Edit vendor">
                        <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(v.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Delete vendor">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );

    return (
        <Card className="animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Vendors</h2>
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search vendors..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-gray-50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            aria-label="Search vendors"
                        />
                    </div>
                    <button onClick={onCreateNew} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg" aria-label="Create new vendor">
                        <PlusCircle className="w-5 h-5" />
                        Create
                    </button>
                </div>
            </div>
            <DataTable headers={headers} data={filteredVendors} renderRow={renderRow} emptyState={
                <div className="p-6">
                    <EmptyState icon={Store} title="No Vendors Yet" message="Add your first vendor to get started." />
                </div>
            }/>
        </Card>
    );
};

const Reports = ({ transactions, customers, invoices }) => {
    const expenseByCategory = React.useMemo(() => {
        const categoryMap = transactions
            .filter(t => t.type === 'expense')
            .reduce((acc, t) => {
                const category = t.category || 'Uncategorized';
                acc[category] = (acc[category] || 0) + t.amount;
                return acc;
            }, {});
        return Object.entries(categoryMap).map(([name, value]) => ({ name, value }));
    }, [transactions]);

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A239EA', '#FF5733'];

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Expenses by Category</h3>
                    {expenseByCategory.length > 0 ? (
                        <div className="h-80 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={expenseByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                        {expenseByCategory.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                         <div className="p-6">
                            <EmptyState icon={BarChart2} title="No Expense Data" message="Track some expenses to see a breakdown here." />
                         </div>
                    )}
                </Card>
            </div>
        </div>
    );
};

const Budgets = ({ budgets, transactions, onCreateNew, onEdit, onDelete, setNotifications }) => {
    const budgetData = React.useMemo(() => {
        return budgets.map(budget => {
            const spent = transactions
                .filter(t => t.type === 'expense' && t.category === budget.category)
                .reduce((sum, t) => sum + t.amount, 0);
            const remaining = budget.amount - spent;
            const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
            return { ...budget, spent, remaining, percentage };
        });
    }, [budgets, transactions]);

    React.useEffect(() => {
        const overspentBudgets = budgetData.filter(b => b.remaining < 0);
        const newNotifications = overspentBudgets.map(b => ({
            id: b.id,
            message: `Budget for "${b.category}" is overspent by $${Math.abs(b.remaining).toFixed(2)}.`
        }));
        setNotifications(newNotifications);
    }, [budgetData, setNotifications]);

    return (
        <Card className="animate-fade-in">
            <div className="flex justify-between items-center mb-6 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Budgets</h2>
                <button onClick={onCreateNew} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg">
                    <PlusCircle className="w-5 h-5" />
                    Create Budget
                </button>
            </div>
            {budgetData.length > 0 ? (
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {budgetData.map(b => (
                        <div key={b.id} className="bg-gray-50 dark:bg-gray-800/50 p-5 rounded-lg">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-lg font-bold text-gray-800 dark:text-gray-200">{b.category}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Monthly Budget</p>
                                </div>
                                <div className="flex items-center gap-2">
                                     <button onClick={() => onEdit(b)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Edit budget">
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => onDelete(b.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Delete budget">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            <div className="mt-4">
                                <div className="flex justify-between text-sm font-medium text-gray-600 dark:text-gray-300">
                                    <span>${b.spent.toFixed(2)} spent</span>
                                    <span>${b.amount.toFixed(2)}</span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mt-1">
                                    <div
                                        className={`h-2.5 rounded-full ${b.percentage > 100 ? 'bg-red-500' : 'bg-green-500'}`}
                                        style={{ width: `${Math.min(b.percentage, 100)}%` }}
                                    ></div>
                                </div>
                                <p className={`mt-2 text-sm font-semibold ${b.remaining >= 0 ? 'text-gray-500' : 'text-red-500'}`}>
                                    {b.remaining >= 0 ? `$${b.remaining.toFixed(2)} remaining` : `$${Math.abs(b.remaining).toFixed(2)} over budget`}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="p-6">
                    <EmptyState icon={Target} title="No Budgets Created" message="Create a budget to track your spending in different categories." />
                </div>
            )}
        </Card>
    );
};


const SettingsComponent = ({ theme, setTheme, userId, householdProfile, onProfileSave }) => {
    const [db, setDb] = React.useState(null);
    const [profileData, setProfileData] = React.useState({
        country: '',
        adults: '',
        children: ''
    });

    React.useEffect(() => {
        if (householdProfile) {
            setProfileData(householdProfile);
        }
    }, [householdProfile]);

    React.useEffect(() => {
        if (firebaseConfig && Object.keys(firebaseConfig).length > 0) {
            const app = initializeApp(firebaseConfig);
            setDb(getFirestore(app));
        }
    }, []);

    const handleThemeChange = async (newTheme) => {
        setTheme(newTheme);
        if (db && userId) {
            try {
                const userDocRef = doc(db, `artifacts/${appId}/users/${userId}/settings`, 'theme');
                await setDoc(userDocRef, { theme: newTheme });
                toast.success("Theme saved successfully!");
            } catch (error) {
                console.error("Error saving theme:", error);
                toast.error("Failed to save theme preference");
            }
        }
    };

    const handleProfileChange = (e) => {
        const { name, value } = e.target;
        setProfileData(prev => ({ ...prev, [name]: value }));
    };

    const handleProfileSubmit = (e) => {
        e.preventDefault();
        onProfileSave(profileData);
    };

    React.useEffect(() => {
        if (db && userId) {
            const userDocRef = doc(db, `artifacts/${appId}/users/${userId}/settings`, 'theme');
            getDoc(userDocRef).then(docSnap => {
                if (docSnap.exists()) {
                    setTheme(docSnap.data().theme || 'light');
                }
            }).catch(error => {
                console.error("Error loading theme:", error);
            });
        }
    }, [db, userId, setTheme]);

    return (
        <div className="space-y-8">
            <Card className="p-6 animate-fade-in">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Settings</h2>
                <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <div>
                            <h3 className="font-semibold text-gray-800 dark:text-gray-200">Appearance</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Switch between light and dark mode.</p>
                        </div>
                        <button
                            onClick={() => handleThemeChange(theme === 'light' ? 'dark' : 'light')}
                            className="relative inline-flex items-center h-6 rounded-full w-11 transition-colors bg-gray-200 dark:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800"
                            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                        >
                            <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ease-in-out duration-200 ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <h3 className="font-semibold text-gray-800 dark:text-gray-200">User ID</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">This is your unique ID for data storage.</p>
                        <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 p-2 rounded-md">
                            <p className="text-xs text-gray-600 dark:text-gray-300 font-mono break-all">{userId || 'Initializing...'}</p>
                        </div>
                    </div>
                </div>
            </Card>
             <Card className="p-6 animate-fade-in">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Household Profile</h2>
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                    <FormSelect label="Country" name="country" value={profileData.country} onChange={handleProfileChange}>
                        <option value="">Select your country</option>
                        {countries.map(c => <option key={c} value={c}>{c}</option>)}
                    </FormSelect>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormInput label="Number of Adults" type="number" min="1" name="adults" value={profileData.adults} onChange={handleProfileChange} placeholder="e.g., 2" />
                        <FormInput label="Number of Children" type="number" min="0" name="children" value={profileData.children} onChange={handleProfileChange} placeholder="e.g., 1" />
                    </div>
                     <div className="flex justify-end gap-4 pt-4">
                        <button type="submit" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Profile</button>
                    </div>
                </form>
            </Card>
        </div>
    );
};

// --- FORM COMPONENTS --- //
const FormInput = ({ label, error, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <input {...props} className={`mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 p-2.5 transition-colors ${error ? 'border-red-500' : ''}`} />
        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
);

const FormSelect = ({ label, children, error, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <select {...props} className={`mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 p-2.5 transition-colors ${error ? 'border-red-500' : ''}`}>
            {children}
        </select>
        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
);

const FormTextarea = ({ label, error, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <textarea {...props} rows="3" className={`mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 p-2.5 transition-colors ${error ? 'border-red-500' : ''}`} />
        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
);

const TransactionForm = ({ onSave, onCancel, transaction }) => {
    const [formData, setFormData] = React.useState(
        transaction || {
            date: new Date().toISOString().slice(0, 10),
            description: '',
            category: '',
            type: 'expense',
            amount: ''
        }
    );
    const [errors, setErrors] = React.useState({});
    const [isSuggesting, setIsSuggesting] = React.useState(false);

    const validateForm = () => {
        const newErrors = {};
        if (!formData.description.trim()) newErrors.description = "Description is required";
        if (!formData.category.trim()) newErrors.category = "Category is required";
        if (!formData.amount || formData.amount <= 0) newErrors.amount = "Amount must be greater than 0";
        if (!formData.date) newErrors.date = "Date is required";
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };
    
    const handleSuggestCategory = async () => {
        if (!formData.description) {
            toast.error("Please enter a description first.");
            return;
        }
        setIsSuggesting(true);
        try {
            const prompt = `Based on the transaction description "${formData.description}", suggest a single, common expense category like "Groceries", "Utilities", "Transport", "Entertainment", "Shopping", "Health", or "Dining". Respond with only the category name.`;
            let chatHistory = [];
            chatHistory.push({ role: "user", parts: [{ text: prompt }] });
            const payload = { contents: chatHistory };
            const apiKey = "" 
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (result.candidates && result.candidates.length > 0 && result.candidates[0].content.parts[0].text) {
                const category = result.candidates[0].content.parts[0].text.trim().replace(/["'.]/g, '');
                setFormData(prev => ({ ...prev, category }));
                toast.success(`Suggested Category: ${category}`);
            } else {
                throw new Error("Invalid response from AI.");
            }
        } catch (error) {
            console.error("Error suggesting category:", error);
            toast.error("Could not suggest a category at this time.");
        } finally {
            setIsSuggesting(false);
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave({
            ...formData,
            amount: parseFloat(formData.amount) || 0
        });
    };

    return (
        <form onSubmit={handleSave} className="space-y-4">
            <FormInput label="Description" type="text" name="description" value={formData.description} onChange={handleChange} required error={errors.description} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Amount" type="number" step="0.01" name="amount" value={formData.amount} onChange={handleChange} required placeholder="0.00" error={errors.amount} />
                <FormSelect label="Type" name="type" value={formData.type} onChange={handleChange}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                </FormSelect>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                     <FormInput label="Category" type="text" name="category" value={formData.category} onChange={handleChange} required placeholder="e.g. Utilities, Salary" error={errors.category} />
                </div>
                <button type="button" onClick={handleSuggestCategory} disabled={isSuggesting} className="flex items-center justify-center gap-2 w-full bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 font-semibold px-4 py-2.5 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900 transition-colors disabled:opacity-50">
                    {isSuggesting ? (
                        <>
                            <div className="w-5 h-5 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin"></div>
                            <span>Thinking...</span>
                        </>
                    ) : (
                        <>
                            <Sparkles className="w-5 h-5" />
                            <span>Suggest Category</span>
                        </>
                    )}
                </button>
            </div>
            <FormInput label="Date" type="date" name="date" value={formData.date} onChange={handleChange} required error={errors.date} />
            <div className="flex justify-end gap-4 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Transaction</button>
            </div>
        </form>
    );
};

const InvoiceForm = ({ onSave, onCancel, invoice, invoices, customers, formId }) => {
    const getNextInvoiceNumber = (allInvoices) => {
        if (!allInvoices || allInvoices.length === 0) {
            return 'INV-001';
        }
        const highestNumber = allInvoices.reduce((max, inv) => {
            const num = parseInt(inv.invoiceNumber.split('-')[1], 10);
            return isNaN(num) ? max : Math.max(max, num);
        }, 0);
        return `INV-${(highestNumber + 1).toString().padStart(3, '0')}`;
    };

    const [formData, setFormData] = React.useState(
        invoice || {
            invoiceNumber: getNextInvoiceNumber(invoices),
            customer: '',
            issueDate: new Date().toISOString().slice(0, 10),
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
            amount: '',
            status: 'Draft',
            description: '',
            attachmentName: '',
            attachmentData: ''
        }
    );
    const [errors, setErrors] = React.useState({});

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 1024 * 500) { // 500KB limit
                toast.error("File is too large. Please select a file smaller than 500KB.");
                return;
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    attachmentName: file.name,
                    attachmentData: reader.result
                }));
            };
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.customer.trim()) newErrors.customer = "Customer is required";
        if (!formData.amount || formData.amount <= 0) newErrors.amount = "Amount must be greater than 0";
        if (!formData.issueDate) newErrors.issueDate = "Issue Date is required";
        if (!formData.dueDate) newErrors.dueDate = "Due Date is required";
        if (new Date(formData.dueDate) < new Date(formData.issueDate)) newErrors.dueDate = "Due Date must be after Issue Date";
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave({ ...formData, amount: parseFloat(formData.amount) || 0 });
    };

    return (
        <form id={formId} onSubmit={handleSave} className="space-y-4">
            <FormSelect label="Customer" name="customer" value={formData.customer} onChange={handleChange} required error={errors.customer}>
                <option value="" disabled>Select a customer</option>
                {customers && customers.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                ))}
            </FormSelect>
            <FormTextarea label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="e.g. Website design services" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Issue Date" type="date" name="issueDate" value={formData.issueDate} onChange={handleChange} required error={errors.issueDate} />
                <FormInput label="Due Date" type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} required error={errors.dueDate} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Amount" type="number" step="0.01" name="amount" value={formData.amount} onChange={handleChange} required placeholder="0.00" error={errors.amount} />
                <FormSelect label="Status" name="status" value={formData.status} onChange={handleChange}>
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Approved">Approved</option>
                    <option value="Waiting for Payment">Waiting for Payment</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                </FormSelect>
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attachment</label>
                <div className="mt-1">
                    <label htmlFor="file-upload-invoice" className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 cursor-pointer">
                        <Paperclip className="w-5 h-5" />
                        <span className="truncate">{formData.attachmentName || 'Take a picture or add file'}</span>
                    </label>
                    <input id="file-upload-invoice" name="file-upload-invoice" type="file" className="sr-only" onChange={handleFileChange} accept="image/*,application/pdf" />
                </div>
                {formData.attachmentName && (
                    <button type="button" onClick={() => setFormData(prev => ({...prev, attachmentName: '', attachmentData: ''}))} className="mt-2 text-sm text-red-500 hover:text-red-700">
                        Remove file
                    </button>
                )}
            </div>
        </form>
    );
};

const BillForm = ({ onSave, onCancel, bill, bills, vendors, budgets, formId }) => {
   const getNextBillNumber = (allBills) => {
        if (!allBills || allBills.length === 0) {
            return 'BILL-001';
        }
        const highestNumber = allBills.reduce((max, b) => {
            const num = parseInt(b.billNumber.split('-')[1], 10);
            return isNaN(num) ? max : Math.max(max, num);
        }, 0);
        return `BILL-${(highestNumber + 1).toString().padStart(3, '0')}`;
    };

    const [formData, setFormData] = React.useState(
        bill || {
            billNumber: getNextBillNumber(bills),
            vendor: '',
            dueDate: new Date().toISOString().slice(0, 10),
            amount: '',
            status: 'Pending',
            description: '',
            category: '',
            frequency: 'One-Time',
            attachmentName: '',
            attachmentData: ''
        }
    );
    const [errors, setErrors] = React.useState({});
    
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 1024 * 500) { // 500KB limit
                toast.error("File is too large. Please select a file smaller than 500KB.");
                return;
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    attachmentName: file.name,
                    attachmentData: reader.result
                }));
            };
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.amount || formData.amount <= 0) newErrors.amount = "Amount must be greater than 0";
        if (!formData.dueDate) newErrors.dueDate = "Due Date is required";
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave({ ...formData, amount: parseFloat(formData.amount) || 0 });
    };

    return (
        <form id={formId} onSubmit={handleSave} className="space-y-4">
            <FormSelect label="Vendor" name="vendor" value={formData.vendor} onChange={handleChange} error={errors.vendor}>
                <option value="">Select a vendor (optional)</option>
                {vendors && vendors.map(v => (
                    <option key={v.id} value={v.name}>{v.name}</option>
                ))}
            </FormSelect>
            <FormTextarea label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="e.g. Monthly office supplies" />
             <FormSelect label="Category" name="category" value={formData.category} onChange={handleChange} error={errors.category}>
                <option value="">Select a category (optional)</option>
                {budgets && budgets.map(b => (
                    <option key={b.id} value={b.category}>{b.category}</option>
                ))}
            </FormSelect>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Due Date" type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} required error={errors.dueDate} />
                <FormInput label="Amount" type="number" step="0.01" name="amount" value={formData.amount} onChange={handleChange} required placeholder="0.00" error={errors.amount} />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormSelect label="Status" name="status" value={formData.status} onChange={handleChange}>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Paid">Paid</option>
                </FormSelect>
                <FormSelect label="Frequency" name="frequency" value={formData.frequency} onChange={handleChange}>
                    <option value="One-Time">One-Time</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                </FormSelect>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attachment</label>
                <div className="mt-1">
                    <label htmlFor="file-upload-bill" className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 cursor-pointer">
                        <Paperclip className="w-5 h-5" />
                        <span className="truncate">{formData.attachmentName || 'Take a picture or add file'}</span>
                    </label>
                    <input id="file-upload-bill" name="file-upload-bill" type="file" className="sr-only" onChange={handleFileChange} accept="image/*,application/pdf" />
                </div>
                 {formData.attachmentName && (
                    <button type="button" onClick={() => setFormData(prev => ({...prev, attachmentName: '', attachmentData: ''}))} className="mt-2 text-sm text-red-500 hover:text-red-700">
                        Remove file
                    </button>
                )}
            </div>
        </form>
    );
};

const SalaryForm = ({ onSave, onCancel, salary, formId }) => {
    const [formData, setFormData] = React.useState(
        salary || {
            companyName: '',
            description: '',
            receiveDate: new Date().toISOString().slice(0, 10),
            amount: '',
            attachmentName: '',
            attachmentData: ''
        }
    );
    const [errors, setErrors] = React.useState({});

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 1024 * 500) { // 500KB limit
                toast.error("File is too large. Please select a file smaller than 500KB.");
                return;
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    attachmentName: file.name,
                    attachmentData: reader.result
                }));
            };
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.companyName.trim()) newErrors.companyName = "Company name is required";
        if (!formData.amount || formData.amount <= 0) newErrors.amount = "Amount must be greater than 0";
        if (!formData.receiveDate) newErrors.receiveDate = "Receive Date is required";
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave({ ...formData, amount: parseFloat(formData.amount) || 0 });
    };

    return (
        <form id={formId} onSubmit={handleSave} className="space-y-4">
            <FormInput label="Company Name" type="text" name="companyName" value={formData.companyName} onChange={handleChange} required placeholder="e.g. Acme Corporation" error={errors.companyName} />
            <FormTextarea label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="e.g. June Salary" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Receive Date" type="date" name="receiveDate" value={formData.receiveDate} onChange={handleChange} required error={errors.receiveDate} />
                <FormInput label="Amount" type="number" step="0.01" name="amount" value={formData.amount} onChange={handleChange} required placeholder="0.00" error={errors.amount} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Payslip / Attachment</label>
                <div className="mt-1">
                    <label htmlFor="file-upload-salary" className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 cursor-pointer">
                        <Paperclip className="w-5 h-5" />
                        <span className="truncate">{formData.attachmentName || 'Take a picture or add file'}</span>
                    </label>
                    <input id="file-upload-salary" name="file-upload-salary" type="file" className="sr-only" onChange={handleFileChange} accept="image/*,application/pdf" />
                </div>
                 {formData.attachmentName && (
                    <button type="button" onClick={() => setFormData(prev => ({...prev, attachmentName: '', attachmentData: ''}))} className="mt-2 text-sm text-red-500 hover:text-red-700">
                        Remove file
                    </button>
                )}
            </div>
        </form>
    );
};


const CustomerForm = ({ onSave, onCancel, customer }) => {
    const [formData, setFormData] = React.useState(
        customer || {
            name: '',
            email: '',
            phone: '',
            address: ''
        }
    );
    const [errors, setErrors] = React.useState({});

    const validateForm = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = "Name is required";
        if (!formData.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = "Email address is invalid";
        }
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave(formData);
    };

    return (
        <form onSubmit={handleSave} className="space-y-4">
            <FormInput label="Full Name" type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. John Doe" error={errors.name} />
            <FormInput label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="e.g. john.doe@example.com" error={errors.email} />
            <FormInput label="Phone Number" type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="e.g. (123) 456-7890" />
            <FormInput label="Address" type="text" name="address" value={formData.address} onChange={handleChange} placeholder="e.g. 123 Main St, Anytown, USA" />
            <div className="flex justify-end gap-4 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Customer</button>
            </div>
        </form>
    );
};

const VendorForm = ({ onSave, onCancel, vendor }) => {
    const [formData, setFormData] = React.useState(
        vendor || {
            name: '',
            email: '',
            phone: '',
            address: ''
        }
    );
    const [errors, setErrors] = React.useState({});

    const validateForm = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = "Name is required";
        if (!formData.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = "Email address is invalid";
        }
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave(formData);
    };

    return (
        <form onSubmit={handleSave} className="space-y-4">
            <FormInput label="Vendor Name" type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Acme Supplies" error={errors.name} />
            <FormInput label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="e.g. contact@acmesupplies.com" error={errors.email} />
            <FormInput label="Phone Number" type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="e.g. (123) 456-7890" />
            <FormInput label="Address" type="text" name="address" value={formData.address} onChange={handleChange} placeholder="e.g. 456 Industrial Ave, Anytown, USA" />
            <div className="flex justify-end gap-4 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Vendor</button>
            </div>
        </form>
    );
};

const BudgetForm = ({ onSave, onCancel, budget, budgets }) => {
    const [formData, setFormData] = React.useState(
        budget || {
            category: '',
            amount: ''
        }
    );
    const [errors, setErrors] = React.useState({});
    
    const existingCategories = React.useMemo(() => budgets.map(b => b.category), [budgets]);

    const validateForm = () => {
        const newErrors = {};
        if (!formData.category.trim()) newErrors.category = "Category is required";
        else if (!budget && existingCategories.includes(formData.category)) newErrors.category = "A budget for this category already exists.";
        if (!formData.amount || formData.amount <= 0) newErrors.amount = "Amount must be greater than 0";
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }
        onSave({ ...formData, amount: parseFloat(formData.amount) || 0 });
    };

    return (
        <form onSubmit={handleSave} className="space-y-4">
            <FormInput label="Category" type="text" name="category" value={formData.category} onChange={handleChange} required placeholder="e.g. Groceries" error={errors.category} disabled={!!budget} />
            <FormInput label="Budget Amount" type="number" step="0.01" name="amount" value={formData.amount} onChange={handleChange} required placeholder="0.00" error={errors.amount} />
            <div className="flex justify-end gap-4 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Budget</button>
            </div>
        </form>
    );
};

// --- LAYOUT COMPONENTS --- //
const Sidebar = ({ activeView, setActiveView, isSidebarOpen, setSidebarOpen }) => {
    const navItems = [
        { name: 'Dashboard', icon: Home, view: 'dashboard' },
        { name: 'Transactions', icon: FileText, view: 'transactions' },
        { name: 'Incomes', icon: DollarSign, view: 'incomes' },
        { name: 'Bills', icon: Receipt, view: 'bills' },
        { name: 'Budgets', icon: Target, view: 'budgets' },
        { name: 'Reports', icon: BarChart2, view: 'reports' },
        { name: 'Customers', icon: Users, view: 'customers' },
        { name: 'Vendors', icon: Store, view: 'vendors' },
        { name: 'Settings', icon: Settings, view: 'settings' },
    ];

    return (
        <>
            <div className={`fixed inset-0 bg-black/40 z-20 lg:hidden transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setSidebarOpen(false)}></div>
            <aside className={`fixed lg:relative z-30 h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-all duration-300 ease-in-out ${isSidebarOpen ? 'w-64' : 'w-20 lg:w-20 -translate-x-full lg:translate-x-0'}`}>
                <div className="flex items-center justify-between h-20 px-6 border-b border-gray-200 dark:border-gray-800 flex-shrink-0">
                    <div className="flex items-center gap-2 overflow-hidden">
                        <svg className="w-8 h-8 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <span className={`text-xl font-bold text-gray-900 dark:text-white whitespace-nowrap transition-opacity duration-200 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`}>AcmeFin</span>
                    </div>
                </div>
                <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto overflow-x-hidden">
                    {navItems.map(item => (
                        <a
                            key={item.name}
                            href="#"
                            onClick={(e) => {
                                e.preventDefault();
                                setActiveView(item.view);
                                if (window.innerWidth < 1024) {
                                    setSidebarOpen(false);
                                }
                            }}
                            className={`flex items-center gap-4 p-3 rounded-lg transition-colors ${activeView === item.view ? 'bg-blue-50 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 font-semibold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                            title={item.name}
                            role="button"
                            aria-current={activeView === item.view ? 'page' : undefined}
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setActiveView(item.view);
                                    if (window.innerWidth < 1024) {
                                        setSidebarOpen(false);
                                    }
                                }
                            }}
                        >
                            <item.icon className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                            <span className={`whitespace-nowrap transition-opacity duration-200 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`}>{item.name}</span>
                        </a>
                    ))}
                </nav>
            </aside>
        </>
    );
};

const Header = ({ title, setSidebarOpen, onLogout, notifications }) => {
    const [isProfileMenuOpen, setProfileMenuOpen] = React.useState(false);
    const [isNotificationMenuOpen, setNotificationMenuOpen] = React.useState(false);
    const profileMenuRef = React.useRef(null);
    const notificationMenuRef = React.useRef(null);

    // Close menus when clicking outside
    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
                setProfileMenuOpen(false);
            }
            if (notificationMenuRef.current && !notificationMenuRef.current.contains(event.target)) {
                setNotificationMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [profileMenuRef, notificationMenuRef]);

    return (
        <header className="flex items-center justify-between h-20 px-4 sm:px-8 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex-shrink-0">
            <div className="flex items-center gap-4">
                <button onClick={() => setSidebarOpen(prev => !prev)} className="lg:hidden text-gray-600 dark:text-gray-300" aria-label="Toggle sidebar">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white capitalize">{title}</h1>
            </div>
            <div className="flex items-center gap-3 sm:gap-6">
                <div className="relative" ref={notificationMenuRef}>
                    <button onClick={() => setNotificationMenuOpen(prev => !prev)} className="relative text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" aria-label="Notifications">
                        <Bell className="w-5 h-5" />
                        {notifications.length > 0 && (
                            <span className="absolute top-0 right-0 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 justify-center items-center text-white text-[10px]">{notifications.length}</span>
                            </span>
                        )}
                    </button>
                     {isNotificationMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-md shadow-lg z-20 ring-1 ring-black ring-opacity-5 focus:outline-none">
                            <div className="p-4 font-bold text-gray-800 dark:text-white border-b dark:border-gray-700">Notifications</div>
                            <div className="py-1 max-h-64 overflow-y-auto">
                                {notifications.length > 0 ? notifications.map(n => (
                                     <div key={n.id} className="flex items-start gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                         <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-full">
                                            <AlertCircle className="w-5 h-5 text-red-500" />
                                         </div>
                                         <span>{n.message}</span>
                                     </div>
                                )) : (
                                    <p className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">No new notifications</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <div className="relative flex items-center gap-3" ref={profileMenuRef}>
                    <UserCircle className="w-9 h-9 text-gray-400 hidden sm:block" />
                    <div className="hidden sm:block">
                        <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">Alex Turner</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Administrator</p>
                    </div>
                    <button onClick={() => setProfileMenuOpen(prev => !prev)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" aria-label="More options">
                        <MoreVertical className="w-5 h-5 text-gray-500" />
                    </button>
                    {isProfileMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-gray-800 rounded-md shadow-lg z-20 ring-1 ring-black ring-opacity-5 focus:outline-none">
                            <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="user-menu-button">
                                <a href="#" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700" role="menuitem">
                                    <UserCircle className="w-5 h-5" />
                                    <span>Change Avatar</span>
                                </a>
                                <a href="#" onClick={(e) => {
                                    e.preventDefault();
                                    onLogout();
                                    setProfileMenuOpen(false);
                                }} className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700" role="menuitem">
                                    <LogOut className="w-5 h-5" />
                                    <span>Logout</span>
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

// --- MAIN APP COMPONENT --- //
export default function App() {
    const [activeView, setActiveView] = React.useState('dashboard');
    const [transactions, setTransactions] = React.useState([]);
    const [invoices, setInvoices] = React.useState([]);
    const [salaries, setSalaries] = React.useState([]);
    const [bills, setBills] = React.useState([]);
    const [customers, setCustomers] = React.useState([]);
    const [vendors, setVendors] = React.useState([]);
    const [budgets, setBudgets] = React.useState([]);
    const [householdProfile, setHouseholdProfile] = React.useState(() => {
        try {
            const savedProfile = localStorage.getItem('householdProfile');
            return savedProfile ? JSON.parse(savedProfile) : null;
        } catch (error) {
            console.error("Error reading household profile from localStorage", error);
            return null;
        }
    });
    const [notifications, setNotifications] = React.useState([]);
    const [isSidebarOpen, setSidebarOpen] = React.useState(window.innerWidth >= 1024);
    const [isTransactionModalOpen, setTransactionModalOpen] = React.useState(false);
    const [isInvoiceModalOpen, setInvoiceModalOpen] = React.useState(false);
    const [isSalaryModalOpen, setSalaryModalOpen] = React.useState(false);
    const [isBillModalOpen, setBillModalOpen] = React.useState(false);
    const [isCustomerModalOpen, setCustomerModalOpen] = React.useState(false);
    const [isVendorModalOpen, setVendorModalOpen] = React.useState(false);
    const [isBudgetModalOpen, setBudgetModalOpen] = React.useState(false);
    const [editingInvoice, setEditingInvoice] = React.useState(null);
    const [editingSalary, setEditingSalary] = React.useState(null);
    const [editingBill, setEditingBill] = React.useState(null);
    const [editingCustomer, setEditingCustomer] = React.useState(null);
    const [editingVendor, setEditingVendor] = React.useState(null);
    const [editingBudget, setEditingBudget] = React.useState(null);
    const [theme, setTheme] = React.useState('light');
    const [db, setDb] = React.useState(null);
    const [auth, setAuth] = React.useState(null);
    const [userId, setUserId] = React.useState(null);
    const [isAuthReady, setIsAuthReady] = React.useState(false);
    const [scriptsLoaded, setScriptsLoaded] = React.useState(false);
    const [confirmAction, setConfirmAction] = React.useState(null);

    // NEW: Budget alert modal state
    const [isBudgetAlertOpen, setBudgetAlertOpen] = React.useState(false);
    const [budgetAlert, setBudgetAlert] = React.useState(null);

    // NEW: Utility function to check budget status
    const checkBudgetStatus = React.useCallback((billData) => {
        if (!billData.category || !budgets.length) return null;
        
        const matchingBudget = budgets.find(budget => budget.category === billData.category);
        if (!matchingBudget) return null;
        
        // Calculate current spending for this category
        const currentSpent = transactions
            .filter(t => t.type === 'expense' && t.category === billData.category)
            .reduce((sum, t) => sum + t.amount, 0);
            
        // Add the new bill amount
        const totalSpent = currentSpent + billData.amount;
        const budgetAmount = matchingBudget.amount;
        
        if (totalSpent > budgetAmount) {
            const overAmount = totalSpent - budgetAmount;
            const percentage = (totalSpent / budgetAmount) * 100;
            
            return {
                category: billData.category,
                budgetAmount,
                totalSpent,
                overAmount,
                percentage
            };
        }
        
        return null;
    }, [budgets, transactions]);

    // Load external scripts for exporting
    React.useEffect(() => {
        const loadScript = (src) => {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = src;
                script.async = true;
                script.onload = resolve;
                script.onerror = reject;
                document.body.appendChild(script);
            });
        };

        Promise.all([
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'),
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js')
        ]).then(() => {
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.23/jspdf.plugin.autotable.min.js')
                .then(() => {
                    setScriptsLoaded(true);
                    console.log("Export scripts loaded successfully.");
                });
        }).catch(error => {
            console.error("Failed to load export scripts:", error);
            toast.error("Could not load export functionality.");
        });

    }, []);

    // Initialize Firebase and Auth
    React.useEffect(() => {
        if (firebaseConfig && Object.keys(firebaseConfig).length > 0) {
            try {
                const app = initializeApp(firebaseConfig);
                const firestoreDb = getFirestore(app);
                const firebaseAuth = getAuth(app);
                setDb(firestoreDb);
                setAuth(firebaseAuth);

                const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
                    if (user) {
                        setUserId(user.uid);
                        setIsAuthReady(true);
                    } else {
                        try {
                            const initialToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;
                            if (initialToken) {
                                await signInWithCustomToken(firebaseAuth, initialToken);
                            } else {
                                await signInAnonymously(firebaseAuth);
                            }
                        } catch (error) {
                            console.error("Error signing in:", error);
                            toast.error("Failed to authenticate user");
                        }
                    }
                });
                return () => unsubscribe();
            } catch (error) {
                console.error("Error initializing Firebase:", error);
                toast.error("Failed to initialize Firebase");
            }
        } else {
            console.error("Firebase config not provided");
            toast.error("Firebase configuration missing");
        }
    }, []);

    // Fetch data from Firestore
    React.useEffect(() => {
        if (isAuthReady && db && userId) {
            const collections = ['transactions', 'invoices', 'salaries', 'bills', 'customers', 'vendors', 'budgets'];
            const setters = {
                transactions: setTransactions,
                invoices: setInvoices,
                salaries: setSalaries,
                bills: setBills,
                customers: setCustomers,
                vendors: setVendors,
                budgets: setBudgets,
            };

            const unsubscribers = collections.map(collName => {
                const collPath = `artifacts/${appId}/users/${userId}/${collName}`;
                const q = query(collection(db, collPath));
                return onSnapshot(q, (querySnapshot) => {
                    const data = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
                    if (collName === 'transactions' || collName === 'bills' || collName === 'invoices' || collName === 'salaries') {
                        const dateField = collName === 'salaries' ? 'receiveDate' : (collName === 'transactions' ? 'date' : 'dueDate');
                        data.sort((a, b) => new Date(b[dateField]) - new Date(a[dateField]));
                    }
                    setters[collName](data);
                }, (error) => {
                    console.error(`Error fetching ${collName}:`, error);
                    toast.error(`Failed to fetch ${collName}`);
                });
            });
            
            return () => unsubscribers.forEach(unsub => unsub());
        }
    }, [isAuthReady, db, userId]);

    // Theme management
    React.useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme]);

    // Handle window resize for sidebar
    React.useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 1024) {
                setSidebarOpen(false);
            } else {
                setSidebarOpen(true);
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    
    React.useEffect(() => {
        try {
            if (householdProfile) {
                localStorage.setItem('householdProfile', JSON.stringify(householdProfile));
            }
        } catch (error) {
            console.error("Error saving household profile to localStorage", error);
        }
    }, [householdProfile]);

    const handleSaveData = async (collectionName, data, options = { showToast: true }) => {
        if (!db || !userId) {
            toast.error("Firestore not initialized");
            return;
        }
        try {
            const collPath = `artifacts/${appId}/users/${userId}/${collectionName}`;
            const { id, ...saveData } = data;
            
            const docRef = await addDoc(collection(db, collPath), saveData);

            if ((collectionName === 'bills' || collectionName === 'invoices') && saveData.status === 'Paid') {
                const transactionData = {
                    date: new Date().toISOString().slice(0, 10),
                    description: saveData.description || (collectionName === 'bills' ? `Payment for Bill ${saveData.billNumber}` : `Payment for Invoice ${saveData.invoiceNumber}`),
                    category: saveData.category || (collectionName === 'bills' ? 'Bill Payment' : 'Invoice Payment'),
                    type: collectionName === 'bills' ? 'expense' : 'income',
                    amount: saveData.amount,
                    relatedDocId: docRef.id 
                };
                const transactionCollPath = `artifacts/${appId}/users/${userId}/transactions`;
                await addDoc(collection(db, transactionCollPath), transactionData);

                toast.success(`${collectionName.slice(0, -1)} saved and transaction recorded!`);

            } else if (options.showToast) {
                toast.success(`${collectionName.slice(0, -1)} saved successfully!`);
            }
        } catch (error) {
            console.error("Error saving document: ", error);
            toast.error(`Failed to save ${collectionName.slice(0, -1)}`);
        }
    };
    
    const handleProfileSave = (profileData) => {
        setHouseholdProfile(profileData);
        toast.success("Profile saved successfully! The benchmark will now appear on your dashboard.");
    };

    // --- Invoice Handlers ---
    const handleUpdateInvoice = async (newInvoiceData, oldInvoiceData) => {
        if (!db || !userId) return;
        const { id, ...data } = newInvoiceData;
        const docRef = doc(db, `artifacts/${appId}/users/${userId}/invoices`, id);

        try {
            await updateDoc(docRef, data);
            toast.success("Invoice updated successfully!");

            const transactionsRef = collection(db, `artifacts/${appId}/users/${userId}/transactions`);
            const q = query(transactionsRef, where("relatedDocId", "==", id));
            const querySnapshot = await getDocs(q);
            const existingTransactionDoc = querySnapshot.docs[0];

            const wasPaid = oldInvoiceData.status === 'Paid';
            const isNowPaid = data.status === 'Paid';

            if (isNowPaid && !wasPaid) {
                if (!existingTransactionDoc) {
                    const transactionData = {
                        date: new Date().toISOString().slice(0, 10),
                        description: data.description || `Payment for Invoice ${data.invoiceNumber}`,
                        category: 'Invoice Payment',
                        type: 'income',
                        amount: data.amount,
                        relatedDocId: id
                    };
                    await addDoc(transactionsRef, transactionData);
                    toast.success("Transaction created for paid invoice!");
                }
            } else if (!isNowPaid && wasPaid) {
                if (existingTransactionDoc) {
                    await deleteDoc(existingTransactionDoc.ref);
                    toast.success("Associated transaction removed.");
                }
            } else if (isNowPaid && wasPaid && (data.amount !== oldInvoiceData.amount || data.description !== oldInvoiceData.description)) {
                if (existingTransactionDoc) {
                    await updateDoc(existingTransactionDoc.ref, { 
                        amount: data.amount,
                        description: data.description || `Payment for Invoice ${data.invoiceNumber}`
                    });
                    toast.success("Associated transaction updated.");
                }
            }
        } catch (error) {
            console.error("Error updating invoice/transaction: ", error);
            toast.error("Failed to update invoice and transaction.");
        }
    };

    const handleDeleteInvoice = (invoiceId) => {
        setConfirmAction({
            title: "Delete Invoice",
            message: "Are you sure you want to delete this invoice? This will also delete any associated transactions. This action cannot be undone.",
            action: async () => {
                 if (!db || !userId) return;
                try {
                    const transactionsRef = collection(db, `artifacts/${appId}/users/${userId}/transactions`);
                    const q = query(transactionsRef, where("relatedDocId", "==", invoiceId));
                    const querySnapshot = await getDocs(q);
                    const deletePromises = [];
                    querySnapshot.forEach((doc) => {
                        deletePromises.push(deleteDoc(doc.ref));
                    });
                    await Promise.all(deletePromises);

                    const docRef = doc(db, `artifacts/${appId}/users/${userId}/invoices`, invoiceId);
                    await deleteDoc(docRef);
                    
                    toast.success("Invoice and associated transactions deleted!");
                } catch (error) {
                    console.error("Error deleting invoice: ", error);
                    toast.error("Failed to delete invoice.");
                }
            }
        });
    };

    const handleEditInvoice = (invoice) => {
        setEditingInvoice(invoice);
        setInvoiceModalOpen(true);
    };

    const handleCreateNewInvoice = () => {
        setEditingInvoice(null);
        setInvoiceModalOpen(true);
    };

    const handleCloseInvoiceModal = () => {
        setEditingInvoice(null);
        setInvoiceModalOpen(false);
    };
    
    // --- Salary Handlers ---
    const handleSaveSalary = async (salaryData) => {
        if (!db || !userId) return;
        try {
            // 1. Save the salary document
            const salaryCollPath = `artifacts/${appId}/users/${userId}/salaries`;
            const { id, ...saveData } = salaryData;
            const docRef = await addDoc(collection(db, salaryCollPath), saveData);
            toast.success("Salary saved successfully!");

            // 2. Create the corresponding transaction
            const transactionData = {
                date: salaryData.receiveDate,
                description: salaryData.description || `Salary from ${salaryData.companyName}`,
                category: 'Payroll Income',
                type: 'income',
                amount: salaryData.amount,
                relatedDocId: docRef.id
            };
            const transactionCollPath = `artifacts/${appId}/users/${userId}/transactions`;
            await addDoc(collection(db, transactionCollPath), transactionData);
            toast.success("Income transaction recorded!");

        } catch (error) {
            console.error("Error saving salary:", error);
            toast.error("Failed to save salary.");
        }
    };

    const handleUpdateSalary = async (newSalaryData) => {
        if (!db || !userId) return;
        const { id, ...data } = newSalaryData;
        try {
            // 1. Update the salary document
            const docRef = doc(db, `artifacts/${appId}/users/${userId}/salaries`, id);
            await updateDoc(docRef, data);
            toast.success("Salary updated successfully!");

            // 2. Find and update the related transaction
            const transactionsRef = collection(db, `artifacts/${appId}/users/${userId}/transactions`);
            const q = query(transactionsRef, where("relatedDocId", "==", id));
            const querySnapshot = await getDocs(q);
            const existingTransactionDoc = querySnapshot.docs[0];

            if (existingTransactionDoc) {
                await updateDoc(existingTransactionDoc.ref, {
                    amount: data.amount,
                    description: data.description || `Salary from ${data.companyName}`,
                    date: data.receiveDate
                });
                toast.success("Associated transaction updated.");
            }
        } catch (error) {
            console.error("Error updating salary:", error);
            toast.error("Failed to update salary.");
        }
    };

    const handleDeleteSalary = (salaryId) => {
        setConfirmAction({
            title: "Delete Salary Record",
            message: "Are you sure you want to delete this salary record and its associated transaction? This action cannot be undone.",
            action: async () => {
                if (!db || !userId) return;
                try {
                    // 1. Delete associated transaction
                    const transactionsRef = collection(db, `artifacts/${appId}/users/${userId}/transactions`);
                    const q = query(transactionsRef, where("relatedDocId", "==", salaryId));
                    const querySnapshot = await getDocs(q);
                    const deletePromises = [];
                    querySnapshot.forEach((doc) => {
                        deletePromises.push(deleteDoc(doc.ref));
                    });
                    await Promise.all(deletePromises);

                    // 2. Delete the salary document
                    const docRef = doc(db, `artifacts/${appId}/users/${userId}/salaries`, salaryId);
                    await deleteDoc(docRef);

                    toast.success("Salary and associated transaction deleted!");
                } catch (error) {
                    console.error("Error deleting salary:", error);
                    toast.error("Failed to delete salary record.");
                }
            }
        });
    };
    
    const handleEditSalary = (salary) => {
        setEditingSalary(salary);
        setSalaryModalOpen(true);
    };

    const handleCreateNewSalary = () => {
        setEditingSalary(null);
        setSalaryModalOpen(true);
    };

    const handleCloseSalaryModal = () => {
        setEditingSalary(null);
        setSalaryModalOpen(false);
    };


    // --- Bill Handlers ---
    const handleUpdateBill = async (newBillData, oldBillData) => {
        if (!db || !userId) return;
        const { id, ...data } = newBillData;
        const docRef = doc(db, `artifacts/${appId}/users/${userId}/bills`, id);

        try {
            await updateDoc(docRef, data);
            toast.success("Bill updated successfully!");

            const transactionsRef = collection(db, `artifacts/${appId}/users/${userId}/transactions`);
            const q = query(transactionsRef, where("relatedDocId", "==", id));
            const querySnapshot = await getDocs(q);
            const existingTransactionDoc = querySnapshot.docs[0];

            const wasPaid = oldBillData.status === 'Paid';
            const isNowPaid = data.status === 'Paid';

            if (isNowPaid && !wasPaid) {
                if (!existingTransactionDoc) {
                    const transactionData = {
                        date: new Date().toISOString().slice(0, 10),
                        description: data.description || `Payment for Bill ${data.billNumber}`,
                        category: data.category || 'Bill Payment',
                        type: 'expense',
                        amount: data.amount,
                        relatedDocId: id
                    };
                    await addDoc(transactionsRef, transactionData);
                    toast.success("Transaction created for paid bill!");
                }
            } else if (!isNowPaid && wasPaid) {
                if (existingTransactionDoc) {
                    await deleteDoc(existingTransactionDoc.ref);
                    toast.success("Associated transaction removed.");
                }
            } else if (isNowPaid && wasPaid && (data.amount !== oldBillData.amount || data.description !== oldBillData.description || data.category !== oldBillData.category)) {
                if (existingTransactionDoc) {
                    await updateDoc(existingTransactionDoc.ref, { 
                        amount: data.amount,
                        description: data.description || `Payment for Bill ${data.billNumber}`,
                        category: data.category || 'Bill Payment'
                    });
                    toast.success("Associated transaction updated.");
                }
            }
        } catch (error) {
            console.error("Error updating bill/transaction: ", error);
            toast.error("Failed to update bill and transaction.");
        }
    };

    const handleDeleteBill = (billId) => {
         setConfirmAction({
            title: "Delete Bill",
            message: "Are you sure you want to delete this bill and any associated transactions? This action cannot be undone.",
            action: async () => {
                if (!db || !userId) return;
                try {
                    const transactionsRef = collection(db, `artifacts/${appId}/users/${userId}/transactions`);
                    const q = query(transactionsRef, where("relatedDocId", "==", billId));
                    const querySnapshot = await getDocs(q);
                    const deletePromises = [];
                    querySnapshot.forEach((doc) => {
                        deletePromises.push(deleteDoc(doc.ref));
                    });
                    await Promise.all(deletePromises);

                    const docRef = doc(db, `artifacts/${appId}/users/${userId}/bills`, billId);
                    await deleteDoc(docRef);

                    toast.success("Bill and associated transactions deleted!");
                } catch (error) {
                    console.error("Error deleting bill: ", error);
                    toast.error("Failed to delete bill.");
                }
            }
        });
    };

    const handleEditBill = (bill) => {
        setEditingBill(bill);
        setBillModalOpen(true);
    };

    const handleCreateNewBill = () => {
        setEditingBill(null);
        setBillModalOpen(true);
    };

    const handleCloseBillModal = () => {
        setEditingBill(null);
        setBillModalOpen(false);
    };

    // --- Customer Handlers ---
    const handleUpdateCustomer = async (customerData) => {
        if (!db || !userId) return;
        const { id, ...data } = customerData;
        const docRef = doc(db, `artifacts/${appId}/users/${userId}/customers`, id);
        try {
            await updateDoc(docRef, data);
            toast.success("Customer updated successfully!");
        } catch (error) {
            console.error("Error updating customer: ", error);
            toast.error("Failed to update customer");
        }
    };

    const handleDeleteCustomer = (customerId) => {
        setConfirmAction({
            title: "Delete Customer",
            message: "Are you sure you want to delete this customer? This action cannot be undone.",
            action: async () => {
                if (!db || !userId) return;
                const docRef = doc(db, `artifacts/${appId}/users/${userId}/customers`, customerId);
                try {
                    await deleteDoc(docRef);
                    toast.success("Customer deleted successfully!");
                } catch (error) {
                    console.error("Error deleting customer: ", error);
                    toast.error("Failed to delete customer");
                }
            }
        });
    };

    const handleEditCustomer = (customer) => {
        setEditingCustomer(customer);
        setCustomerModalOpen(true);
    };

    const handleCreateNewCustomer = () => {
        setEditingCustomer(null);
        setCustomerModalOpen(true);
    };

    const handleCloseCustomerModal = () => {
        setEditingCustomer(null);
        setCustomerModalOpen(false);
    };

    // --- Vendor Handlers ---
    const handleUpdateVendor = async (vendorData) => {
        if (!db || !userId) return;
        const { id, ...data } = vendorData;
        const docRef = doc(db, `artifacts/${appId}/users/${userId}/vendors`, id);
        try {
            await updateDoc(docRef, data);
            toast.success("Vendor updated successfully!");
        } catch (error) {
            console.error("Error updating vendor: ", error);
            toast.error("Failed to update vendor");
        }
    };

    const handleDeleteVendor = (vendorId) => {
        setConfirmAction({
            title: "Delete Vendor",
            message: "Are you sure you want to delete this vendor? This action cannot be undone.",
            action: async () => {
                if (!db || !userId) return;
                const docRef = doc(db, `artifacts/${appId}/users/${userId}/vendors`, vendorId);
                try {
                    await deleteDoc(docRef);
                    toast.success("Vendor deleted successfully!");
                } catch (error) {
                    console.error("Error deleting vendor: ", error);
                    toast.error("Failed to delete vendor");
                }
            }
        });
    };

    const handleEditVendor = (vendor) => {
        setEditingVendor(vendor);
        setVendorModalOpen(true);
    };

    const handleCreateNewVendor = () => {
        setEditingVendor(null);
        setVendorModalOpen(true);
    };

    const handleCloseVendorModal = () => {
        setEditingVendor(null);
        setVendorModalOpen(false);
    };

    // --- Budget Handlers ---
    const handleUpdateBudget = async (budgetData) => {
        if (!db || !userId) return;
        const { id, ...data } = budgetData;
        const docRef = doc(db, `artifacts/${appId}/users/${userId}/budgets`, id);
        try {
            await updateDoc(docRef, data);
            toast.success("Budget updated successfully!");
        } catch (error) {
            console.error("Error updating budget: ", error);
            toast.error("Failed to update budget");
        }
    };

    const handleDeleteBudget = (budgetId) => {
        setConfirmAction({
            title: "Delete Budget",
            message: "Are you sure you want to delete this budget? This action cannot be undone.",
            action: async () => {
                if (!db || !userId) return;
                const docRef = doc(db, `artifacts/${appId}/users/${userId}/budgets`, budgetId);
                try {
                    await deleteDoc(docRef);
                    toast.success("Budget deleted successfully!");
                } catch (error) {
                    console.error("Error deleting budget: ", error);
                    toast.error("Failed to delete budget");
                }
            }
        });
    };

    const handleEditBudget = (budget) => {
        setEditingBudget(budget);
        setBudgetModalOpen(true);
    };

    const handleCreateNewBudget = () => {
        setEditingBudget(null);
        setBudgetModalOpen(true);
    };

    const handleCloseBudgetModal = () => {
        setEditingBudget(null);
        setBudgetModalOpen(false);
    };

    const handleLogout = async () => {
        if (auth) {
            try {
                await signOut(auth);
                setUserId(null);
                setIsAuthReady(false);
                toast.success("You have been logged out.");
            } catch (error) {
                console.error("Error signing out: ", error);
                toast.error("Failed to log out.");
            }
        }
    };


    const renderContent = () => {
        if (!isAuthReady) {
            return <SkeletonLoader />;
        }
        switch (activeView) {
            case 'dashboard':
                return <Dashboard transactions={transactions} invoices={invoices} bills={bills} householdProfile={householdProfile} />;
            case 'transactions':
                return <Transactions transactions={transactions} onAddNew={() => setTransactionModalOpen(true)} scriptsLoaded={scriptsLoaded} />;
            case 'incomes':
                return <IncomesComponent 
                            invoices={invoices} 
                            salaries={salaries}
                            onCreateNewInvoice={handleCreateNewInvoice} 
                            onEditInvoice={handleEditInvoice} 
                            onDeleteInvoice={handleDeleteInvoice}
                            onCreateNewSalary={handleCreateNewSalary}
                            onEditSalary={handleEditSalary}
                            onDeleteSalary={handleDeleteSalary}
                        />;
            case 'bills':
                return <Bills bills={bills} onCreateNew={handleCreateNewBill} onEdit={handleEditBill} onDelete={handleDeleteBill} />;
            case 'budgets':
                return <Budgets budgets={budgets} transactions={transactions} onCreateNew={handleCreateNewBudget} onEdit={handleEditBudget} onDelete={handleDeleteBudget} setNotifications={setNotifications} />;
            case 'reports':
                return <Reports transactions={transactions} customers={customers} invoices={invoices} />;
            case 'customers':
                return <Customers customers={customers} onCreateNew={handleCreateNewCustomer} onEdit={handleEditCustomer} onDelete={handleDeleteCustomer} />;
            case 'vendors':
                return <Vendors vendors={vendors} onCreateNew={handleCreateNewVendor} onEdit={handleEditVendor} onDelete={handleDeleteVendor} />;
            case 'settings':
                return <SettingsComponent theme={theme} setTheme={setTheme} userId={userId} householdProfile={householdProfile} onProfileSave={handleProfileSave}/>;
            default:
                return <div className="text-center p-8 text-gray-500">Select a section</div>;
        }
    };

    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans antialiased">
            <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
            <Sidebar activeView={activeView} setActiveView={setActiveView} isSidebarOpen={isSidebarOpen} setSidebarOpen={setSidebarOpen} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header title={activeView} setSidebarOpen={setSidebarOpen} onLogout={handleLogout} notifications={notifications} />
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 dark:bg-gray-900 p-4 sm:p-6 lg:p-8">
                    {renderContent()}
                </main>
            </div>
            
            {/* --- Modals --- */}
            <ConfirmationModal 
                isOpen={!!confirmAction}
                onClose={() => setConfirmAction(null)}
                onConfirm={() => {
                    if (confirmAction && typeof confirmAction.action === 'function') {
                        confirmAction.action();
                    }
                    setConfirmAction(null);
                }}
                title={confirmAction?.title || "Confirm Action"}
                message={confirmAction?.message || "Are you sure?"}
            />

            <Modal isOpen={isTransactionModalOpen} onClose={() => setTransactionModalOpen(false)} title="Add New Transaction">
                <TransactionForm onSave={(data) => { handleSaveData('transactions', data); setTransactionModalOpen(false); }} onCancel={() => setTransactionModalOpen(false)} />
            </Modal>
            
            <Modal 
                isOpen={isInvoiceModalOpen} 
                onClose={handleCloseInvoiceModal} 
                title={editingInvoice ? "Edit Invoice" : "Create New Invoice"}
                footer={
                    <div className="flex justify-end gap-4">
                        <button type="button" onClick={handleCloseInvoiceModal} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                        <button type="submit" form="invoice-form" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Invoice</button>
                    </div>
                }
            >
                <InvoiceForm
                    formId="invoice-form"
                    onSave={(data) => {
                        if (editingInvoice) {
                            handleUpdateInvoice({ ...data, id: editingInvoice.id }, editingInvoice);
                        } else {
                            handleSaveData('invoices', data);
                        }
                        handleCloseInvoiceModal();
                    }}
                    onCancel={handleCloseInvoiceModal}
                    invoice={editingInvoice}
                    invoices={invoices}
                    customers={customers}
                />
            </Modal>

            <Modal 
                isOpen={isSalaryModalOpen} 
                onClose={handleCloseSalaryModal} 
                title={editingSalary ? "Edit Salary" : "Create New Salary"}
                footer={
                     <div className="flex justify-end gap-4">
                        <button type="button" onClick={handleCloseSalaryModal} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                        <button type="submit" form="salary-form" className="px-4 py-2 font-semibold text-white bg-green-600 border border-transparent rounded-lg shadow-sm hover:bg-green-700 transition-colors">Save Salary</button>
                    </div>
                }
            >
                <SalaryForm
                    formId="salary-form"
                    onSave={(data) => {
                        if (editingSalary) {
                            handleUpdateSalary({ ...data, id: editingSalary.id });
                        } else {
                            handleSaveSalary(data);
                        }
                        handleCloseSalaryModal();
                    }}
                    onCancel={handleCloseSalaryModal}
                    salary={editingSalary}
                />
            </Modal>

            <Modal 
                isOpen={isBillModalOpen} 
                onClose={handleCloseBillModal} 
                title={editingBill ? "Edit Bill" : "Create New Bill"}
                footer={
                     <div className="flex justify-end gap-4">
                        <button type="button" onClick={handleCloseBillModal} className="px-4 py-2 font-semibold text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                        <button type="submit" form="bill-form" className="px-4 py-2 font-semibold text-white bg-blue-600 border border-transparent rounded-lg shadow-sm hover:bg-blue-700 transition-colors">Save Bill</button>
                    </div>
                }
            >
                <BillForm
                    formId="bill-form"
                    onSave={(data) => {
                        if (editingBill) {
                            handleUpdateBill({ ...data, id: editingBill.id }, editingBill);
                        } else {
                            handleSaveData('bills', data);
                        }
                        handleCloseBillModal();
                    }}
                    onCancel={handleCloseBillModal}
                    bill={editingBill}
                    bills={bills}
                    vendors={vendors}
                    budgets={budgets}
                />
            </Modal>

            <Modal isOpen={isCustomerModalOpen} onClose={handleCloseCustomerModal} title={editingCustomer ? "Edit Customer" : "Create New Customer"}>
                <CustomerForm
                    onSave={(data) => {
                        if (editingCustomer) {
                            handleUpdateCustomer({ ...data, id: editingCustomer.id });
                        } else {
                            handleSaveData('customers', data);
                        }
                        handleCloseCustomerModal();
                    }}
                    onCancel={handleCloseCustomerModal}
                    customer={editingCustomer}
                />
            </Modal>

            <Modal isOpen={isVendorModalOpen} onClose={handleCloseVendorModal} title={editingVendor ? "Edit Vendor" : "Create New Vendor"}>
                <VendorForm
                    onSave={(data) => {
                        if (editingVendor) {
                            handleUpdateVendor({ ...data, id: editingVendor.id });
                        } else {
                            handleSaveData('vendors', data);
                        }
                        handleCloseVendorModal();
                    }}
                    onCancel={handleCloseVendorModal}
                    vendor={editingVendor}
                />
            </Modal>
            
            <Modal isOpen={isBudgetModalOpen} onClose={handleCloseBudgetModal} title={editingBudget ? "Edit Budget" : "Create New Budget"}>
                <BudgetForm
                    onSave={(data) => {
                        if (editingBudget) {
                            handleUpdateBudget({ ...data, id: editingBudget.id });
                        } else {
                            handleSaveData('budgets', data);
                        }
                        handleCloseBudgetModal();
                    }}
                    onCancel={handleCloseBudgetModal}
                    budget={editingBudget}
                    budgets={budgets}
                />
            </Modal>
        </div>
    );
}
