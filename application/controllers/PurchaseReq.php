<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class PurchaseReq extends MY_Controller {
    public function __construct() {
        parent::__construct();
    }

    public function index() {
        $this->breadcrumb->add('Purchase Requisitions');
        $this->views('PR/index', [
            'title' => 'pr-list',
        ]);
    }

    public function create() {
        $this->breadcrumb->add('Purchase Requisitions', base_url('PurchaseReq'));
        $this->breadcrumb->add('New Purchase Requisition');
        $this->views('PR/form', [
            'title' => 'pr-create',
            'prId' => '',
        ]);
    }

    public function edit($id = '') {
        $this->breadcrumb->add('Purchase Requisitions', base_url('PurchaseReq'));
        $this->breadcrumb->add('Edit PR #' . $id);
        $this->views('PR/form', [
            'title' => 'pr-edit',
            'prId' => $id,
        ]);
    }

    public function detail($id = '') {
        $this->breadcrumb->add('Purchase Requisitions', base_url('PurchaseReq'));
        $this->breadcrumb->add('PR Detail #' . $id);
        $this->views('PR/detail', [
            'title' => 'pr-detail',
            'prId' => $id,
        ]);
    }

    public function purchaser_map() {
        $this->breadcrumb->add('Purchase Requisitions', base_url('PurchaseReq'));
        $this->breadcrumb->add('Purchaser by Cost Center');
        $this->views('PR/purchaser-map', [
            'title' => 'pr-purchaser-map',
        ]);
    }
}
