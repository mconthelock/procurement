<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Quotations extends MY_Controller {
    public function __construct() {
        parent::__construct();
    }

    public function index() {
        $this->breadcrumb->add('Quotations');
        $this->views('Quotations/index', [
            'title' => 'quotations',
        ]);
    }

    public function detail($id = '') {
        $decodedId = urldecode($id);
        $this->breadcrumb->add('Quotations', base_url('Quotations'));
        $this->breadcrumb->add($decodedId !== '' ? 'Quotation Detail' : 'New Quotation');
        $this->views('Quotations/detail', [
            'id' => $decodedId,
            'mode' => $decodedId !== '' ? 'edit' : 'create',
            'title' => 'quotations',
        ]);
    }
}
