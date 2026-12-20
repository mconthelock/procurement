<?php
defined('BASEPATH') OR exit('No direct script access allowed');

/*
| -------------------------------------------------------------------------
| URI ROUTING
| -------------------------------------------------------------------------
| This file lets you re-map URI requests to specific controller functions.
|
| Typically there is a one-to-one relationship between a URL string
| and its corresponding controller class/method. The segments in a
| URL normally follow this pattern:
|
|	example.com/class/method/id/
|
| In some instances, however, you may want to remap this relationship
| so that a different class/function is called than the one
| corresponding to the URL.
|
| Please see the user guide for complete details:
|
|	https://codeigniter.com/user_guide/general/routing.html
|
| -------------------------------------------------------------------------
| RESERVED ROUTES
| -------------------------------------------------------------------------
|
| There are three reserved routes:
|
|	$route['default_controller'] = 'welcome';
|
| This route indicates which controller class should be loaded if the
| URI contains no data. In the above example, the "welcome" class
| would be loaded.
|
|	$route['404_override'] = 'errors/page_missing';
|
| This route will tell the Router which controller/method to use if those
| provided in the URL cannot be matched to a valid route.
|
|	$route['translate_uri_dashes'] = FALSE;
|
| This is not exactly a route, but allows you to automatically route
| controller and method names that contain dashes. '-' isn't a valid
| class or method name character, so it requires translation.
| When you set this option to TRUE, it will replace ALL dashes in the
| controller and method URI segments.
|
| Examples:	my-controller/index	-> my_controller/index
|		my-controller/my-method	-> my_controller/my_method
*/
$route['default_controller'] = 'home';
$route['404_override'] = '';
$route['translate_uri_dashes'] = FALSE;

// Budget Management & Planning System
$route['budget'] = 'budget/index';
$route['budget/categories'] = 'budget/categories';
$route['budget/gl-mapping'] = 'budget/gl_mapping';
$route['budget/cycles'] = 'budget/cycles';
$route['budget/plans'] = 'budget/plans';
$route['budget/plans/(:any)/edit'] = 'budget/plan_edit/$1';
$route['budget/forms/(:any)/(:any)/(:any)/(:any)/(:any)'] = 'budget/form_view/$1/$2/$3/$4/$5';
$route['budget/shared-pools'] = 'budget/shared_pools';
$route['budget/transactions'] = 'budget/transactions';
$route['budget/reports/actual-vs-budget'] = 'budget/report_actual_vs_budget';
$route['budget/reports/variance'] = 'budget/report_variance';
$route['budget/reports/five-year'] = 'budget/report_five_year';
$route['budget/reports/cash-flow'] = 'budget/report_cash_flow';
