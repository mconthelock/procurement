<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Categories extends MY_Controller {
    public function __construct() {
        parent::__construct();
    }

    public function index() {
        $this->breadcrumb->add('Categories');
        $this->views('Categories/index', [
            'title' => 'nav-product-category',
        ]);
    }

    public function detail($id = '') {
        $decodedId = urldecode($id);
        $this->breadcrumb->add('Categories', base_url('Categories'));
        $this->breadcrumb->add($decodedId !== '' ? 'Category Detail' : 'New Category');
        $this->views('Categories/detail', [
            'id' => $decodedId,
            'mode' => $decodedId !== '' ? 'edit' : 'create',
            'title' => 'nav-product-category',
        ]);
    }
}