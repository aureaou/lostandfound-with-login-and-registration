<?php
namespace App\Models;
use App\Database;
class Faculty {
    public static function all() {
        $stmt = Database::get()->query('SELECT id,name,code,latitude,longitude FROM faculties');
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}
