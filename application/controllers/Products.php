<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Products extends MY_Controller {
    public function __construct() {
        parent::__construct();
    }

    public function index() {
        $this->breadcrumb->add('Product Catalog');
        $this->views('Products/index', [
            'title' => 'nav-products',
        ]);
    }

    public function detail($id = '') {
        $decodedId = urldecode($id);
        $this->breadcrumb->add('Product Catalog', base_url('Products'));
        $this->breadcrumb->add($decodedId !== '' ? 'Product Detail' : 'New Product');
        $this->views('products/detail', [
            'id' => $decodedId,
            'mode' => $decodedId !== '' ? 'edit' : 'create',
            'title' => 'nav-products',
        ]);
    }
}