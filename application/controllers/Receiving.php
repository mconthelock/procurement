<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Receiving extends MY_Controller {
    public function __construct(){
        parent::__construct();
    }

    public function index(){
        $this->breadcrumb->add('WH Receiving Summary');
        $this->views('receiving/index', ['title' => 'nav-receiving']);
    }
}
