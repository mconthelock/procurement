<?php
defined('BASEPATH') or exit('No direct script access allowed');

class Partshortage extends MY_Controller
{
    public function __construct()
    {
        parent::__construct();
    }

    public function index()
    {
        $this->breadcrumb->add('Bulk Part Shortage Report');
        $this->views('Partshortage/index', [
            'title' => 'partshortage',
        ]);
    }
}
